import type { Client } from "../clients/schema.js";
import type { BillingData } from "../invoices/repository.js";
import type { Invoice, InvoiceStatus } from "../invoices/schema.js";
import type { Payment, StoredPaymentEvent } from "../payments/schema.js";

const clientRows = [
  [
    "79a000000000000000000001",
    "Mara Ellison",
    "Fieldwork Studio",
    "mara@fieldwork.example",
    "+1 415 555 0138",
    "418 Valencia Street, San Francisco, CA 94103",
  ],
  [
    "79a000000000000000000002",
    "Dev Shah",
    "Trellis Labs",
    "dev@trellis.example",
    "+1 206 555 0172",
    "91 Pine Street, Seattle, WA 98101",
  ],
  [
    "79a000000000000000000003",
    "Nia Brooks",
    "Harbor Public Works",
    "nia@harbor.example",
    "+1 312 555 0129",
    "200 West Lake Street, Chicago, IL 60606",
  ],
  [
    "79a000000000000000000004",
    "Jon Bell",
    "Grain & Form",
    "jon@grainform.example",
    "+1 503 555 0181",
    "44 Division Street, Portland, OR 97202",
  ],
  [
    "79a000000000000000000005",
    "Inez Moore",
    "Civic Thread",
    "inez@civicthread.example",
    "+1 718 555 0106",
    "28 Bergen Street, Brooklyn, NY 11201",
  ],
  [
    "79a000000000000000000006",
    "Mira Patel",
    "Northline Health",
    "mira@northline.example",
    "+1 617 555 0154",
    "12 Summer Street, Boston, MA 02110",
  ],
] as const;
export const clients: Client[] = clientRows.map(
  ([id, name, company, email, phone, billingAddress]) => ({
    id,
    name,
    company,
    email,
    phone,
    billingAddress,
    currency: "USD",
    createdAt: "2026-06-02T09:00:00.000Z",
  }),
);

const services = [
  "Discovery facilitation",
  "Research synthesis",
  "Interface system audit",
  "Team workshop",
  "Prototype validation",
  "Implementation review",
];
const statuses: InvoiceStatus[] = [
  "paid",
  "paid",
  "paid",
  "paid",
  "paid",
  "paid",
  "paid",
  "paid",
  "paid",
  "overdue",
  "overdue",
  "overdue",
  "sent",
  "sent",
  "draft",
  "draft",
  "void",
  "void",
];

export function calculateTotals(
  lines: Array<{ quantity: number; unitPriceCents: number }>,
  taxRateBps: number,
) {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.quantity * line.unitPriceCents,
    0,
  );
  const taxCents = Math.round((subtotalCents * taxRateBps) / 10_000);
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
}

export const invoices: Invoice[] = statuses.map((status, index) => {
  const client = clients[index % clients.length]!;
  const month = 6 + (index % 3);
  const created = new Date(Date.UTC(2026, month, 3 + (index % 18), 9));
  const lines = Array.from({ length: 1 + (index % 3) }, (_, lineIndex) => {
    const quantity = 1 + ((index + lineIndex) % 3);
    const unitPriceCents = 38_000 + index * 2_250 + lineIndex * 12_500;
    return {
      id: `line-${index + 1}-${lineIndex + 1}`,
      description: services[(index + lineIndex) % services.length]!,
      quantity,
      unitPriceCents,
      amountCents: quantity * unitPriceCents,
    };
  });
  const taxRateBps = [0, 500, 825][index % 3]!;
  const totals = calculateTotals(lines, taxRateBps);
  const dueDate =
    status === "overdue"
      ? `2026-08-${String(10 + index).padStart(2, "0")}`
      : `2026-10-${String(5 + (index % 20)).padStart(2, "0")}`;
  const timestamp = created.toISOString();
  return {
    id: (0x79b000000000000000000001n + BigInt(index))
      .toString(16)
      .padStart(24, "0"),
    number: `INV-2026-${String(1001 + index)}`,
    clientId: client.id,
    clientName: client.company,
    status,
    issuedAt: status === "draft" ? null : timestamp,
    dueDate,
    lineItems: lines,
    taxRateBps,
    ...totals,
    amountDueCents:
      status === "paid" || status === "void" ? 0 : totals.totalCents,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
});

export const payments: Payment[] = invoices
  .slice(0, 9)
  .map((invoice, index) => ({
    id: (0x79c000000000000000000001n + BigInt(index))
      .toString(16)
      .padStart(24, "0"),
    invoiceId: invoice.id,
    invoiceNumber: invoice.number,
    clientName: invoice.clientName,
    amountCents: invoice.totalCents,
    provider: "fake",
    providerRef: `pay_seed_${index + 1}`,
    paidAt: `2026-09-${String(1 + (index % 3)).padStart(2, "0")}T${String(9 + index).padStart(2, "0")}:00:00.000Z`,
  }));
const events: StoredPaymentEvent[] = payments.map((payment, index) => ({
  eventId: `evt_seed_${index + 1}`,
  createdAt: payment.paidAt,
  type: "payment.succeeded",
  sessionId: `cs_seed_${index + 1}`,
  invoiceId: payment.invoiceId,
  amountCents: payment.amountCents,
  disposition: "applied",
}));
export const billingFixture: BillingData = {
  revision: 1,
  clients,
  invoices,
  payments,
  sessions: [],
  events,
};
