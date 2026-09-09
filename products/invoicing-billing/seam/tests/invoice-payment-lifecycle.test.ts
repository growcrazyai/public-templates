import { createHmac } from "node:crypto";

import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl)
  throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("a draft is issued, paid through a signed event, and reconciled exactly once", async () => {
  const clients = await api("/api/clients");
  expect(clients.status).toBe(200);
  const clientId = (await clients.json()).data[0].id as string;

  const created = await api("/api/invoices", {
    method: "POST",
    body: JSON.stringify({
      clientId,
      dueDate: "2026-10-24",
      taxRateBps: 825,
      lineItems: [
        {
          description: "Quarterly planning workshop",
          quantity: 2,
          unitPriceCents: 47500,
        },
        {
          description: "Decision log handoff",
          quantity: 1,
          unitPriceCents: 18000,
        },
      ],
    }),
  });
  expect(created.status).toBe(201);
  const draft = (await created.json()).data;
  expect(draft).toMatchObject({
    status: "draft",
    subtotalCents: 113000,
    taxCents: 9323,
    totalCents: 122323,
    amountDueCents: 122323,
  });

  const issued = await api(`/api/invoices/${draft.id}/issue`, {
    method: "POST",
    body: "{}",
  });
  expect(issued.status).toBe(200);
  expect((await issued.json()).data.status).toBe("sent");

  const checkoutResponse = await api("/api/payments/checkout", {
    method: "POST",
    body: JSON.stringify({ invoiceId: draft.id }),
  });
  expect(checkoutResponse.status).toBe(201);
  const checkout = (await checkoutResponse.json()).data;
  expect(checkout).toMatchObject({
    invoiceId: draft.id,
    amountCents: 122323,
    provider: "fake",
    status: "pending",
  });

  const event = {
    eventId: "evt_seam_invoice_paid",
    createdAt: "2026-09-03T20:30:00.000Z",
    type: "payment.succeeded",
    sessionId: checkout.id,
    invoiceId: draft.id,
    amountCents: checkout.amountCents,
  };
  const signature = createHmac("sha256", "local-fixture-key")
    .update(JSON.stringify(event))
    .digest("hex");
  const applied = await api("/api/payments/webhook", {
    method: "POST",
    headers: { "x-fake-signature": signature },
    body: JSON.stringify(event),
  });
  expect(applied.status).toBe(200);
  expect((await applied.json()).data.disposition).toBe("applied");

  const duplicate = await api("/api/payments/webhook", {
    method: "POST",
    headers: { "x-fake-signature": signature },
    body: JSON.stringify(event),
  });
  expect(duplicate.status).toBe(200);
  expect((await duplicate.json()).data.disposition).toBe("duplicate");

  const reconciled = await api(`/api/invoices/${draft.id}`);
  expect((await reconciled.json()).data).toMatchObject({
    status: "paid",
    amountDueCents: 0,
  });
  const payments = await api("/api/payments");
  const matching = (await payments.json()).data.filter(
    (payment: { invoiceId: string }) => payment.invoiceId === draft.id,
  );
  expect(matching).toHaveLength(1);
});

test("the public API refuses to void a seeded paid invoice with the exact conflict", async () => {
  const response = await api("/api/invoices/79b000000000000000000001/void", {
    method: "POST",
    body: "{}",
    headers: { "x-request-id": "seam-paid-void" },
  });
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: {
      code: "PAID_INVOICE_CANNOT_BE_VOIDED",
      message:
        "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
      requestId: "seam-paid-void",
    },
  });
});

function api(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    headers: {
      accept: "application/json",
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });
}
