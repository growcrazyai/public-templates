import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { clientIdParamsSchema, clientSchema } from "../clients/schema.js";
import {
  createInvoiceSchema,
  invoiceIdParamsSchema,
  invoiceSchema,
  listInvoicesQuerySchema,
} from "../invoices/schema.js";
import {
  checkoutSessionSchema,
  createCheckoutSchema,
  paymentEventSchema,
  paymentSchema,
  sessionParamsSchema,
} from "../payments/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z
    .object({
      page: z.number().int(),
      pageSize: z.number().int(),
      total: z.number().int(),
      hasNext: z.boolean(),
    })
    .strict(),
);
const NoteEnvelope = registry.register(
  "NoteEnvelope",
  z.object({ data: Note }).strict(),
);
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const ErrorEnvelope = registry.register(
  "ErrorEnvelope",
  z
    .object({
      error: z
        .object({
          code: z.string(),
          message: z.string(),
          fields: z.record(z.string(), z.array(z.string())).optional(),
          requestId: z.string(),
        })
        .strict(),
    })
    .strict(),
);
const Client = registry.register("Client", clientSchema);
const Invoice = registry.register("Invoice", invoiceSchema);
const Payment = registry.register("Payment", paymentSchema);
const CheckoutSession = registry.register(
  "CheckoutSession",
  checkoutSessionSchema,
);
const ClientEnvelope = registry.register(
  "ClientEnvelope",
  z.object({ data: Client }).strict(),
);
const InvoiceEnvelope = registry.register(
  "InvoiceEnvelope",
  z.object({ data: Invoice }).strict(),
);
const CheckoutEnvelope = registry.register(
  "CheckoutEnvelope",
  z.object({ data: CheckoutSession }).strict(),
);
const DispositionEnvelope = registry.register(
  "PaymentDispositionEnvelope",
  z
    .object({
      data: z
        .object({
          disposition: z.enum(["applied", "duplicate", "out_of_order"]),
        })
        .strict(),
    })
    .strict(),
);
const ClientCollectionEnvelope = registry.register(
  "ClientCollectionEnvelope",
  z.object({ data: z.array(Client), pageInfo: PageInfo }).strict(),
);
const InvoiceCollectionEnvelope = registry.register(
  "InvoiceCollectionEnvelope",
  z.object({ data: z.array(Invoice), pageInfo: PageInfo }).strict(),
);
const PaymentCollectionEnvelope = registry.register(
  "PaymentCollectionEnvelope",
  z.object({ data: z.array(Payment), pageInfo: PageInfo }).strict(),
);

const response = (
  schema: z.ZodType,
  description: string,
  example: unknown,
) => ({
  description,
  content: { "application/json": { schema, example } },
});
const validationExample = {
  error: {
    code: "VALIDATION_ERROR",
    message: "Check the highlighted fields.",
    fields: { title: ["Enter a title"] },
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const notFoundExample = {
  error: {
    code: "NOTE_NOT_FOUND",
    message: "Note not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message:
      "This note changed after you opened it. Review the latest version and try again.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const internalExample = {
  error: {
    code: "INTERNAL_ERROR",
    message: "The request could not be completed.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const noteExample = {
  id: "65a000000000000000000001",
  title: "Release checklist",
  body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
  pinned: true,
  createdAt: "2026-08-31T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};

registry.registerPath({
  method: "get",
  path: "/api/notes",
  summary: "List notes",
  request: { query: listNotesQuerySchema },
  responses: {
    200: response(NoteCollectionEnvelope, "A page of notes.", {
      data: [noteExample],
      pageInfo: { page: 1, pageSize: 10, total: 18, hasNext: true },
    }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

const clientExample = {
  id: "79a000000000000000000001",
  name: "Mara Ellison",
  company: "Fieldwork Studio",
  email: "mara@fieldwork.example",
  phone: "+1 415 555 0138",
  billingAddress: "418 Valencia Street, San Francisco, CA 94103",
  currency: "USD",
  createdAt: "2026-06-02T09:00:00.000Z",
};
const invoiceExample = {
  id: "79b00000000000000000000d",
  number: "INV-2026-1013",
  clientId: clientExample.id,
  clientName: clientExample.company,
  status: "sent",
  issuedAt: "2026-07-15T09:00:00.000Z",
  dueDate: "2026-10-17",
  lineItems: [
    {
      id: "line-13-1",
      description: "Discovery facilitation",
      quantity: 1,
      unitPriceCents: 65000,
      amountCents: 65000,
    },
  ],
  taxRateBps: 0,
  subtotalCents: 65000,
  taxCents: 0,
  totalCents: 65000,
  amountDueCents: 65000,
  createdAt: "2026-07-15T09:00:00.000Z",
  updatedAt: "2026-07-15T09:00:00.000Z",
};
const paymentExample = {
  id: "79c000000000000000000001",
  invoiceId: "79b000000000000000000001",
  invoiceNumber: "INV-2026-1001",
  clientName: "Fieldwork Studio",
  amountCents: 65000,
  provider: "fake",
  providerRef: "evt_seed_1",
  paidAt: "2026-09-01T09:00:00.000Z",
};
const checkoutExample = {
  id: "cs_fake_0000000001",
  invoiceId: invoiceExample.id,
  amountCents: invoiceExample.totalCents,
  provider: "fake",
  status: "pending",
  expiresAt: "2026-09-03T19:30:00.000Z",
};
const notFoundBilling = {
  error: {
    code: "INVOICE_NOT_FOUND",
    message: "Invoice not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const clientNotFound = {
  error: {
    code: "CLIENT_NOT_FOUND",
    message: "Client not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const checkoutNotFound = {
  error: {
    code: "CHECKOUT_NOT_FOUND",
    message: "Checkout session or invoice not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const invoiceStatusConflict = {
  error: {
    code: "INVOICE_STATUS_CONFLICT",
    message: "A sent invoice cannot be issued.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const invoiceNotPayable = {
  error: {
    code: "INVOICE_NOT_PAYABLE",
    message: "A draft invoice cannot enter checkout.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const paymentMismatch = {
  error: {
    code: "PAYMENT_MISMATCH",
    message:
      "The payment amount or invoice does not match the checkout session.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const paidVoidConflict = {
  error: {
    code: "PAID_INVOICE_CANNOT_BE_VOIDED",
    message:
      "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const signatureError = {
  error: {
    code: "WEBHOOK_SIGNATURE_INVALID",
    message: "The payment event signature is invalid.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};

registry.registerPath({
  method: "get",
  path: "/api/clients",
  summary: "List billing clients",
  responses: {
    200: response(ClientCollectionEnvelope, "Every client record.", {
      data: [clientExample],
      pageInfo: { page: 1, pageSize: 6, total: 6, hasNext: false },
    }),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/clients/{id}",
  summary: "Get a billing client",
  request: { params: clientIdParamsSchema },
  responses: {
    200: response(ClientEnvelope, "The client record.", {
      data: clientExample,
    }),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The client does not exist.", clientNotFound),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/invoices",
  summary: "List invoices",
  request: { query: listInvoicesQuerySchema },
  responses: {
    200: response(
      InvoiceCollectionEnvelope,
      "Invoices matching the status filter.",
      {
        data: [invoiceExample],
        pageInfo: { page: 1, pageSize: 18, total: 18, hasNext: false },
      },
    ),
    400: response(ErrorEnvelope, "The filter is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/invoices",
  summary: "Create a draft invoice",
  request: {
    body: { content: { "application/json": { schema: createInvoiceSchema } } },
  },
  responses: {
    201: response(InvoiceEnvelope, "The server-calculated draft.", {
      data: { ...invoiceExample, status: "draft", issuedAt: null },
    }),
    400: response(
      ErrorEnvelope,
      "The invoice input is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The client does not exist.", clientNotFound),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/invoices/{id}",
  summary: "Get an invoice",
  request: { params: invoiceIdParamsSchema },
  responses: {
    200: response(
      InvoiceEnvelope,
      "The invoice with calculated lines and totals.",
      { data: invoiceExample },
    ),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(
      ErrorEnvelope,
      "The invoice does not exist.",
      notFoundBilling,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/invoices/{id}/issue",
  summary: "Issue a draft invoice",
  request: { params: invoiceIdParamsSchema },
  responses: {
    200: response(InvoiceEnvelope, "The issued invoice.", {
      data: invoiceExample,
    }),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(
      ErrorEnvelope,
      "The invoice does not exist.",
      notFoundBilling,
    ),
    409: response(
      ErrorEnvelope,
      "The lifecycle transition is invalid.",
      invoiceStatusConflict,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/invoices/{id}/void",
  summary: "Void an unpaid invoice",
  request: { params: invoiceIdParamsSchema },
  responses: {
    200: response(InvoiceEnvelope, "The void invoice.", {
      data: { ...invoiceExample, status: "void", amountDueCents: 0 },
    }),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(
      ErrorEnvelope,
      "The invoice does not exist.",
      notFoundBilling,
    ),
    409: response(
      ErrorEnvelope,
      "Paid invoices cannot be voided.",
      paidVoidConflict,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/payments",
  summary: "List reconciled payments",
  responses: {
    200: response(PaymentCollectionEnvelope, "Most recent payments first.", {
      data: [paymentExample],
      pageInfo: { page: 1, pageSize: 9, total: 9, hasNext: false },
    }),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/payments/checkout",
  summary: "Create an invoice checkout",
  request: {
    body: { content: { "application/json": { schema: createCheckoutSchema } } },
  },
  responses: {
    201: response(CheckoutEnvelope, "A fake-provider checkout session.", {
      data: checkoutExample,
    }),
    400: response(ErrorEnvelope, "The request is invalid.", validationExample),
    404: response(
      ErrorEnvelope,
      "The invoice does not exist.",
      notFoundBilling,
    ),
    409: response(
      ErrorEnvelope,
      "The invoice is not payable.",
      invoiceNotPayable,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/payments/webhook",
  summary: "Reconcile a signed payment event",
  request: {
    body: { content: { "application/json": { schema: paymentEventSchema } } },
  },
  responses: {
    200: response(DispositionEnvelope, "The ledger disposition.", {
      data: { disposition: "applied" },
    }),
    400: response(ErrorEnvelope, "The event is invalid.", validationExample),
    401: response(ErrorEnvelope, "The signature is invalid.", signatureError),
    404: response(
      ErrorEnvelope,
      "The checkout does not exist.",
      checkoutNotFound,
    ),
    409: response(
      ErrorEnvelope,
      "The event conflicts with checkout state.",
      paymentMismatch,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/payments/fake-complete/{id}",
  summary: "Complete the local fake checkout",
  request: { params: sessionParamsSchema },
  responses: {
    200: response(DispositionEnvelope, "The fake event ledger disposition.", {
      data: { disposition: "applied" },
    }),
    400: response(
      ErrorEnvelope,
      "The session identifier is invalid.",
      validationExample,
    ),
    404: response(
      ErrorEnvelope,
      "The checkout does not exist.",
      checkoutNotFound,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/notes",
  summary: "Create a note",
  request: {
    body: { content: { "application/json": { schema: createNoteSchema } } },
  },
  responses: {
    201: response(NoteEnvelope, "The created note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/notes/{id}",
  summary: "Update a note",
  request: {
    params: noteParamsSchema,
    body: { content: { "application/json": { schema: updateNoteSchema } } },
  },
  responses: {
    200: response(NoteEnvelope, "The updated note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    409: response(ErrorEnvelope, "The update token is stale.", conflictExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(
  registry.definitions,
).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Ledgerline billing API",
    version: "1.0.0",
    description:
      "Versionless clients, server-calculated invoices, and signed payment reconciliation.",
  },
});
