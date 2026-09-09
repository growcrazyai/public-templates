import { ObjectId, type Db } from "mongodb";
import { AppError } from "../errors/app-error.js";
import {
  mutateBilling,
  readBilling,
  type BillingData,
  type MemoryBillingState,
} from "../invoices/repository.js";
import type {
  CheckoutSession,
  CreateCheckoutInput,
  Payment,
  PaymentEvent,
} from "./schema.js";
export interface PaymentRepository {
  list(): Promise<Payment[]>;
  checkout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  session(id: string): Promise<CheckoutSession | null>;
  apply(event: PaymentEvent): Promise<"applied" | "duplicate" | "out_of_order">;
}
function make(
  read: () => BillingData | Promise<BillingData>,
  mutate: <T>(change: (data: BillingData) => T) => Promise<T>,
  nextId: () => string,
): PaymentRepository {
  return {
    async list() {
      return structuredClone(
        (await read()).payments.toSorted((a, b) =>
          b.paidAt.localeCompare(a.paidAt),
        ),
      );
    },
    checkout(input) {
      return mutate((data) => {
        const invoice = data.invoices.find(
          (item) => item.id === input.invoiceId,
        );
        if (!invoice)
          throw new AppError(404, "INVOICE_NOT_FOUND", "Invoice not found.");
        if (
          !(["sent", "overdue"] as const).includes(
            invoice.status as "sent" | "overdue",
          )
        )
          throw new AppError(
            409,
            "INVOICE_NOT_PAYABLE",
            `A ${invoice.status} invoice cannot enter checkout.`,
          );
        const existing = data.sessions.find(
          (item) => item.invoiceId === invoice.id && item.status === "pending",
        );
        if (existing) return existing;
        const session: CheckoutSession = {
          id: `cs_fake_${nextId().slice(-10)}`,
          invoiceId: invoice.id,
          amountCents: invoice.amountDueCents,
          provider: "fake",
          status: "pending",
          expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        };
        data.sessions.push(session);
        return session;
      });
    },
    async session(id) {
      return structuredClone(
        (await read()).sessions.find((item) => item.id === id) ?? null,
      );
    },
    apply(event) {
      return mutate((data) => {
        if (data.events.some((item) => item.eventId === event.eventId))
          return "duplicate" as const;
        const session = data.sessions.find(
          (item) => item.id === event.sessionId,
        );
        const invoice = data.invoices.find(
          (item) => item.id === event.invoiceId,
        );
        if (!session || !invoice)
          throw new AppError(
            404,
            "CHECKOUT_NOT_FOUND",
            "Checkout session or invoice not found.",
          );
        const last = data.payments
          .filter((item) => item.invoiceId === invoice.id)
          .toSorted((a, b) => b.paidAt.localeCompare(a.paidAt))[0];
        if (
          session.status !== "pending" ||
          invoice.status === "paid" ||
          invoice.status === "void" ||
          (last && Date.parse(event.createdAt) <= Date.parse(last.paidAt))
        ) {
          data.events.push({ ...event, disposition: "out_of_order" });
          return "out_of_order" as const;
        }
        if (
          session.invoiceId !== invoice.id ||
          session.amountCents !== event.amountCents ||
          invoice.amountDueCents !== event.amountCents
        )
          throw new AppError(
            409,
            "PAYMENT_MISMATCH",
            "The payment amount or invoice does not match the checkout session.",
          );
        const payment: Payment = {
          id: nextId(),
          invoiceId: invoice.id,
          invoiceNumber: invoice.number,
          clientName: invoice.clientName,
          amountCents: event.amountCents,
          provider: "fake",
          providerRef: event.eventId,
          paidAt: event.createdAt,
        };
        data.payments.push(payment);
        session.status = "succeeded";
        invoice.status = "paid";
        invoice.amountDueCents = 0;
        invoice.updatedAt = event.createdAt;
        data.events.push({ ...event, disposition: "applied" });
        return "applied" as const;
      });
    },
  };
}
export function createMemoryPaymentRepository(
  state: MemoryBillingState,
): PaymentRepository {
  return make(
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
      (0x79e000000000000000000000n + BigInt(state.sequence + 1))
        .toString(16)
        .padStart(24, "0"),
  );
}
export function createMongoPaymentRepository(database: Db): PaymentRepository {
  return make(
    () => readBilling(database),
    (change) => mutateBilling(database, change),
    () => new ObjectId().toHexString(),
  );
}
