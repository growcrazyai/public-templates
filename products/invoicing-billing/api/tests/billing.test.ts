import { createHmac } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createMemoryClientRepository } from "../src/clients/repository.js";
import {
  createMemoryBillingState,
  createMemoryInvoiceRepository,
} from "../src/invoices/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { createMemoryPaymentRepository } from "../src/payments/repository.js";
import {
  billingFixture,
  clients,
  invoices,
} from "../src/seed/billing-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";
function testApp() {
  const state = createMemoryBillingState(billingFixture);
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    clients: createMemoryClientRepository(state),
    invoices: createMemoryInvoiceRepository(state),
    payments: createMemoryPaymentRepository(state),
  });
}
const sign = (event: object) =>
  createHmac("sha256", "local-fixture-key")
    .update(JSON.stringify(event))
    .digest("hex");
describe("billing HTTP interface", () => {
  it("seeds six clients, eighteen invoices across every state and three months, and nine payments", async () => {
    const app = testApp();
    const clientPage = await request(app).get("/api/clients");
    const invoicePage = await request(app).get("/api/invoices");
    const paymentPage = await request(app).get("/api/payments");
    expect(clientPage.body.data).toHaveLength(6);
    expect(invoicePage.body.data).toHaveLength(18);
    expect(
      new Set(
        invoicePage.body.data.map((item: { status: string }) => item.status),
      ),
    ).toEqual(new Set(["draft", "sent", "paid", "overdue", "void"]));
    expect(
      new Set(
        invoicePage.body.data.map((item: { createdAt: string }) =>
          item.createdAt.slice(0, 7),
        ),
      ),
    ).toHaveLength(3);
    expect(paymentPage.body.data).toHaveLength(9);
  });
  it("computes every line, subtotal, tax, and total on the server", async () => {
    const app = testApp();
    const created = await request(app)
      .post("/api/invoices")
      .send({
        clientId: clients[0]!.id,
        dueDate: "2026-10-20",
        taxRateBps: 825,
        lineItems: [
          {
            description: "Service design sprint",
            quantity: 2,
            unitPriceCents: 125_00,
          },
          {
            description: "Findings playback",
            quantity: 1,
            unitPriceCents: 50_00,
          },
        ],
      })
      .expect(201);
    expect(
      created.body.data.lineItems.map(
        (line: { amountCents: number }) => line.amountCents,
      ),
    ).toEqual([25_000, 5_000]);
    expect(created.body.data).toMatchObject({
      subtotalCents: 30_000,
      taxCents: 2_475,
      totalCents: 32_475,
      amountDueCents: 32_475,
      status: "draft",
    });
  });
  it("issues, checks out, applies one signed event, ignores its duplicate, and records payment", async () => {
    const app = testApp();
    const draft = invoices.find((item) => item.status === "draft")!;
    await request(app)
      .post(`/api/invoices/${draft.id}/issue`)
      .send({})
      .expect(200);
    const checkout = (
      await request(app)
        .post("/api/payments/checkout")
        .send({ invoiceId: draft.id })
        .expect(201)
    ).body.data;
    const event = {
      eventId: "evt_test_paid",
      createdAt: "2026-09-03T19:00:00.000Z",
      type: "payment.succeeded",
      sessionId: checkout.id,
      invoiceId: draft.id,
      amountCents: checkout.amountCents,
    };
    expect(
      (
        await request(app)
          .post("/api/payments/webhook")
          .set("x-fake-signature", sign(event))
          .send(event)
      ).body.data.disposition,
    ).toBe("applied");
    expect(
      (
        await request(app)
          .post("/api/payments/webhook")
          .set("x-fake-signature", sign(event))
          .send(event)
      ).body.data.disposition,
    ).toBe("duplicate");
    expect(
      (await request(app).get(`/api/invoices/${draft.id}`)).body.data,
    ).toMatchObject({ status: "paid", amountDueCents: 0 });
    expect((await request(app).get("/api/payments")).body.data).toHaveLength(
      10,
    );
  });
  it("records an out-of-order payment event without creating a second payment", async () => {
    const app = testApp();
    const sent = invoices.find((item) => item.status === "sent")!;
    const checkout = (
      await request(app)
        .post("/api/payments/checkout")
        .send({ invoiceId: sent.id })
    ).body.data;
    const first = {
      eventId: "evt_current",
      createdAt: "2026-09-03T20:00:00.000Z",
      type: "payment.succeeded",
      sessionId: checkout.id,
      invoiceId: sent.id,
      amountCents: checkout.amountCents,
    };
    await request(app)
      .post("/api/payments/webhook")
      .set("x-fake-signature", sign(first))
      .send(first)
      .expect(200);
    const old = {
      ...first,
      eventId: "evt_old",
      createdAt: "2026-09-03T19:00:00.000Z",
    };
    expect(
      (
        await request(app)
          .post("/api/payments/webhook")
          .set("x-fake-signature", sign(old))
          .send(old)
      ).body.data.disposition,
    ).toBe("out_of_order");
    expect((await request(app).get("/api/payments")).body.data).toHaveLength(
      10,
    );
  });
  it("rejects an unsigned payment event before it reaches the ledger", async () => {
    const app = testApp();
    const event = {
      eventId: "evt_unsigned",
      createdAt: "2026-09-03T20:00:00.000Z",
      type: "payment.succeeded",
      sessionId: "cs_fake_missing",
      invoiceId: invoices[0]!.id,
      amountCents: invoices[0]!.totalCents,
    };
    const response = await request(app)
      .post("/api/payments/webhook")
      .set("x-request-id", "req-unsigned-payment")
      .send(event)
      .expect(401);
    expect(response.body).toEqual({
      error: {
        code: "WEBHOOK_SIGNATURE_INVALID",
        message: "The payment event signature is invalid.",
        requestId: "req-unsigned-payment",
      },
    });
    expect((await request(app).get("/api/payments")).body.data).toHaveLength(9);
  });
  it("returns the exact conflict when a paid invoice is voided", async () => {
    const app = testApp();
    const paid = invoices.find((item) => item.status === "paid")!;
    const response = await request(app)
      .post(`/api/invoices/${paid.id}/void`)
      .set("x-request-id", "req-paid-void")
      .send({})
      .expect(409);
    expect(response.body).toEqual({
      error: {
        code: "PAID_INVOICE_CANNOT_BE_VOIDED",
        message:
          "A paid invoice cannot be voided. Record a correcting payment outside this demonstration.",
        requestId: "req-paid-void",
      },
    });
  });
});
