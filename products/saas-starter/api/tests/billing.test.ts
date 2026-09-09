import { createHmac } from "node:crypto";

import request from "supertest";
import { describe, expect, it } from "vitest";

import { createSaasTestApp } from "./saas-test-app.js";

async function signedInAgent() {
  const agent = request.agent(createSaasTestApp());
  await agent
    .post("/api/auth/session")
    .set("content-type", "application/json")
    .send({
      email: "owner@example.test",
      password: "correct-horse-battery-staple",
    });
  return agent;
}

function signature(payload: object) {
  return createHmac("sha256", "local-fixture-key")
    .update(JSON.stringify(payload))
    .digest("hex");
}

describe("payments pack", () => {
  it("publishes three plans and the active organization's subscription, usage, and invoices", async () => {
    const agent = await signedInAgent();
    const plans = await agent.get("/api/billing/plans");
    const subscription = await agent.get("/api/billing/subscription");
    const invoices = await agent.get("/api/billing/invoices");
    const entitlement = await agent.get(
      "/api/billing/entitlements/team-sharing",
    );

    expect(plans.status).toBe(200);
    expect(plans.body.data.map((plan: { id: string }) => plan.id)).toEqual([
      "free",
      "team",
      "scale",
    ]);
    expect(subscription.body.data.status).toBe("active");
    expect(subscription.body.data.usage).toEqual({ seats: 4, seatLimit: 10 });
    expect(invoices.body.data).toHaveLength(2);
    expect(entitlement.body.data).toEqual({
      key: "team-sharing",
      allowed: true,
    });
  });

  it("creates checkout and portal sessions through the fake provider", async () => {
    const agent = await signedInAgent();
    const checkout = await agent
      .post("/api/billing/checkout")
      .set("content-type", "application/json")
      .send({ planId: "scale", interval: "yearly" });
    const portal = await agent
      .post("/api/billing/portal")
      .set("content-type", "application/json")
      .send({});

    expect(checkout.status).toBe(201);
    expect(checkout.body.data).toMatchObject({
      provider: "fake",
      state: "pending",
    });
    expect(checkout.body.data.url).toContain("/checkout/success");
    expect(portal.body.data.url).toContain("/settings/billing");
  });

  it("verifies signatures and makes webhook delivery idempotent and ordered", async () => {
    const app = createSaasTestApp();
    const newest = {
      eventId: "evt_active_002",
      createdAt: "2026-09-03T12:00:00.000Z",
      type: "subscription.updated",
      organizationId: "65b000000000000000000001",
      status: "trialing",
    };
    const older = {
      ...newest,
      eventId: "evt_active_001",
      createdAt: "2026-09-03T11:00:00.000Z",
      status: "past_due",
    };

    const unsigned = await request(app)
      .post("/api/billing/webhook")
      .set("content-type", "application/json")
      .send(newest);
    const applied = await request(app)
      .post("/api/billing/webhook")
      .set("content-type", "application/json")
      .set("x-demo-signature", signature(newest))
      .send(newest);
    const duplicate = await request(app)
      .post("/api/billing/webhook")
      .set("content-type", "application/json")
      .set("x-demo-signature", signature(newest))
      .send(newest);
    const outOfOrder = await request(app)
      .post("/api/billing/webhook")
      .set("content-type", "application/json")
      .set("x-demo-signature", signature(older))
      .send(older);

    expect(unsigned.status).toBe(401);
    expect(applied.body.data.disposition).toBe("applied");
    expect(duplicate.body.data.disposition).toBe("duplicate");
    expect(outOfOrder.body.data.disposition).toBe("out_of_order");
  });
});
