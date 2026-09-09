import request from "supertest";
import { describe, expect, it } from "vitest";

import { createSaasTestApp } from "./saas-test-app.js";

async function signedInAgent(email = "owner@example.test") {
  const agent = request.agent(createSaasTestApp());
  await agent
    .post("/api/auth/session")
    .set("content-type", "application/json")
    .send({ email, password: "correct-horse-battery-staple" });
  return agent;
}

describe("organization tenancy", () => {
  it("lists, creates, and switches organizations for the current member", async () => {
    const agent = await signedInAgent();
    const initial = await agent.get("/api/orgs");
    expect(initial.status).toBe(200);
    expect(initial.body.data).toHaveLength(2);

    const created = await agent
      .post("/api/orgs")
      .set("content-type", "application/json")
      .send({ name: "Product Studio" });
    expect(created.status).toBe(201);
    expect(created.body.data.membership.role).toBe("owner");

    const switched = await agent
      .post(`/api/orgs/${created.body.data.organization.id}/switch`)
      .set("content-type", "application/json")
      .send({});
    expect(switched.status).toBe(200);
    expect(switched.body.data.activeOrganizationId).toBe(
      created.body.data.organization.id,
    );

    const subscription = await agent.get("/api/billing/subscription");
    expect(subscription.status).toBe(200);
    expect(subscription.body.data).toMatchObject({
      organizationId: created.body.data.organization.id,
      planId: "free",
      status: "free",
      usage: { seats: 1, seatLimit: 2 },
    });
  });

  it("allows owner invitations and rejects a viewer role", async () => {
    const owner = await signedInAgent();
    const organizations = await owner.get("/api/orgs");
    const organizationId = organizations.body.data[0].organization.id;
    const invitation = await owner
      .post(`/api/orgs/${organizationId}/invitations`)
      .set("content-type", "application/json")
      .send({ email: "new.member@example.test", role: "member" });
    expect(invitation.status).toBe(201);
    expect(invitation.body.data).toMatchObject({
      email: "new.member@example.test",
      role: "member",
      status: "pending",
    });

    const viewer = await signedInAgent("viewer@example.test");
    const forbidden = await viewer
      .post(`/api/orgs/${organizationId}/invitations`)
      .set("content-type", "application/json")
      .send({ email: "blocked@example.test", role: "member" });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe("ROLE_REQUIRED");
  });
});
