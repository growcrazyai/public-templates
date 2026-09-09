import { ObjectId, type Db } from "mongodb";
import type { Client } from "../clients/schema.js";
import { AppError } from "../errors/app-error.js";
import type {
  CheckoutSession,
  Payment,
  StoredPaymentEvent,
} from "../payments/schema.js";
import type {
  CreateInvoiceInput,
  Invoice,
  ListInvoicesQuery,
} from "./schema.js";

export type BillingData = {
  revision: number;
  clients: Client[];
  invoices: Invoice[];
  payments: Payment[];
  sessions: CheckoutSession[];
  events: StoredPaymentEvent[];
};
export type MemoryBillingState = { data: BillingData; sequence: number };
export interface InvoiceRepository {
  list(query: ListInvoicesQuery): Promise<Invoice[]>;
  get(id: string): Promise<Invoice | null>;
  create(input: CreateInvoiceInput): Promise<Invoice>;
  issue(id: string): Promise<Invoice | null>;
  void(id: string): Promise<Invoice | null>;
}
export function createMemoryBillingState(
  initial: BillingData,
): MemoryBillingState {
  return { data: structuredClone(initial), sequence: 0 };
}
export function calculateInvoice(input: CreateInvoiceInput) {
  const lineItems = input.lineItems.map((line, index) => ({
    id: `line-new-${index + 1}`,
    ...line,
    amountCents: line.quantity * line.unitPriceCents,
  }));
  const subtotalCents = lineItems.reduce(
    (sum, line) => sum + line.amountCents,
    0,
  );
  const taxCents = Math.round((subtotalCents * input.taxRateBps) / 10_000);
  return {
    lineItems,
    subtotalCents,
    taxCents,
    totalCents: subtotalCents + taxCents,
  };
}
function makeRepository(
  read: () => BillingData | Promise<BillingData>,
  mutate: <T>(change: (data: BillingData) => T) => Promise<T>,
  nextId: () => string,
): InvoiceRepository {
  return {
    async list(query) {
      return structuredClone(
        (await read()).invoices
          .filter((invoice) => !query.status || invoice.status === query.status)
          .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async get(id) {
      return structuredClone(
        (await read()).invoices.find((invoice) => invoice.id === id) ?? null,
      );
    },
    create(input) {
      return mutate((data) => {
        const client = data.clients.find((item) => item.id === input.clientId);
        if (!client)
          throw new AppError(404, "CLIENT_NOT_FOUND", "Client not found.");
        const totals = calculateInvoice(input);
        const timestamp = new Date().toISOString();
        const invoice: Invoice = {
          id: nextId(),
          number: `INV-2026-${String(1001 + data.invoices.length)}`,
          clientId: client.id,
          clientName: client.company,
          status: "draft",
          issuedAt: null,
          dueDate: input.dueDate,
          taxRateBps: input.taxRateBps,
          ...totals,
          amountDueCents: totals.totalCents,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        data.invoices.push(invoice);
        return invoice;
      });
    },
    issue(id) {
      return mutate((data) => {
        const invoice = data.invoices.find((item) => item.id === id);
        if (!invoice) return null;
        if (invoice.status !== "draft")
          throw new AppError(
            409,
            "INVOICE_STATUS_CONFLICT",
            `A ${invoice.status} invoice cannot be issued.`,
          );
        invoice.status = "sent";
        invoice.issuedAt = new Date().toISOString();
        invoice.updatedAt = invoice.issuedAt;
        return invoice;
      });
    },
    void(id) {
      return mutate((data) => {
        const invoice = data.invoices.find((item) => item.id === id);
        if (!invoice) return null;
        if (invoice.status === "paid")
          throw new AppError(
            409,
            "PAID_INVOICE_CANNOT_BE_VOIDED",
            "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
          );
        if (invoice.status === "void") return invoice;
        invoice.status = "void";
        invoice.amountDueCents = 0;
        invoice.updatedAt = new Date().toISOString();
        return invoice;
      });
    },
  };
}
export function createMemoryInvoiceRepository(
  state: MemoryBillingState,
): InvoiceRepository {
  return makeRepository(
    () => structuredClone(state.data),
    async (change) => {
      const next = structuredClone(state.data);
      const result = change(next);
      next.revision += 1;
      state.data = next;
      state.sequence += 1;
      return structuredClone(result);
    },
    () =>
      (0x79d000000000000000000000n + BigInt(state.sequence + 1))
        .toString(16)
        .padStart(24, "0"),
  );
}
export function createMongoInvoiceRepository(database: Db): InvoiceRepository {
  return makeRepository(
    () => readBilling(database),
    (change) => mutateBilling(database, change),
    () => new ObjectId().toHexString(),
  );
}
type BillingDocument = BillingData & { _id: "billing" };
export async function readBilling(database: Db): Promise<BillingData> {
  const document = await database
    .collection<BillingDocument>("billing_state")
    .findOne({ _id: "billing" });
  if (!document) throw new Error("billing state is not seeded");
  const { _id: _ignored, ...data } = document;
  return data;
}
export async function mutateBilling<T>(
  database: Db,
  change: (data: BillingData) => T,
): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await readBilling(database);
    const next = structuredClone(current);
    const result = change(next);
    next.revision = current.revision + 1;
    const write = await database
      .collection<BillingDocument>("billing_state")
      .replaceOne({ _id: "billing", revision: current.revision }, next);
    if (write.modifiedCount === 1) return structuredClone(result);
  }
  throw new AppError(
    409,
    "BILLING_CONFLICT",
    "The billing record changed during this request. Try again.",
  );
}
