import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryActivityRepository } from "../src/activities/repository.js";
import { createMemoryCompanyRepository } from "../src/companies/repository.js";
import { createMemoryContactRepository } from "../src/contacts/repository.js";
import { createMemoryDealRepository } from "../src/deals/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { crmFixture } from "../src/seed/crm-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function testApp() {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    companies: createMemoryCompanyRepository(crmFixture.companies),
    contacts: createMemoryContactRepository(crmFixture.contacts),
    deals: createMemoryDealRepository(crmFixture.deals),
    activities: createMemoryActivityRepository(crmFixture.activities),
  });
}

describe("CRM records", () => {
  it("seeds exact related company, contact, deal, and activity populations", async () => {
    const app = testApp();
    const [companies, contacts, deals, activities] = await Promise.all([
      request(app).get("/api/companies?page=1&sort=name-asc"),
      request(app).get("/api/contacts?page=1&sort=name-asc"),
      request(app).get("/api/deals?page=1&sort=value-desc"),
      request(app).get("/api/activities?page=1&sort=occurred-desc"),
    ]);

    expect(companies.body.pageInfo.total).toBe(10);
    expect(contacts.body.pageInfo.total).toBe(24);
    expect(deals.body.pageInfo.total).toBe(15);
    expect(activities.body.pageInfo.total).toBe(40);
    expect(new Set(crmFixture.deals.map((deal) => deal.stage))).toEqual(new Set(["lead", "qualified", "proposal", "won", "lost"]));
  });

  it("resolves company and contact relationships on detail records", async () => {
    const app = testApp();
    const contact = crmFixture.contacts[0]!;
    const company = await request(app).get(`/api/companies/${contact.companyId}`);
    const detail = await request(app).get(`/api/contacts/${contact.id}`);

    expect(company.status).toBe(200);
    expect(detail.status).toBe(200);
    expect(detail.body.data.companyName).toBe(company.body.data.name);
  });

  it("progresses a deal and appends a visible activity", async () => {
    const app = testApp();
    const deal = crmFixture.deals.find((item) => item.stage === "lead")!;
    const progressed = await request(app)
      .patch(`/api/deals/${deal.id}/stage`)
      .send({ stage: "qualified", updatedAt: deal.updatedAt, actorName: "Avery Stone" });
    const activity = await request(app).get(`/api/activities?recordType=deal&recordId=${deal.id}&page=1&sort=occurred-desc`);

    expect(progressed.status).toBe(200);
    expect(progressed.body.data).toMatchObject({ stage: "qualified" });
    expect(activity.body.data[0]).toMatchObject({ recordId: deal.id, kind: "note", actorName: "Avery Stone" });
    expect(activity.body.data[0].summary).toContain("Lead → Qualified");
  });

  it("logs a named call, email, or note against a record", async () => {
    const deal = crmFixture.deals[0]!;
    const response = await request(testApp()).post("/api/activities").send({ recordType: "deal", recordId: deal.id, kind: "call", summary: "Confirmed the security review for Thursday afternoon.", actorName: "Morgan Lee" });
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ recordType: "deal", recordId: deal.id, kind: "call", actorName: "Morgan Lee" });
    expect(response.body.data.occurredAt).toMatch(/Z$/);
  });

  it("returns a canonical 409 for stale deal progression", async () => {
    const app = testApp();
    const deal = crmFixture.deals.find((item) => item.stage === "lead")!;
    await request(app).patch(`/api/deals/${deal.id}/stage`).send({ stage: "qualified", updatedAt: deal.updatedAt, actorName: "Avery Stone" });
    const stale = await request(app)
      .patch(`/api/deals/${deal.id}/stage`)
      .set("x-request-id", "req-stale-deal")
      .send({ stage: "qualified", updatedAt: deal.updatedAt, actorName: "Avery Stone" });

    expect(stale.status).toBe(409);
    expect(stale.body).toEqual({ error: { code: "DEAL_CONFLICT", message: "This deal changed after you opened it. Load the current stage and try again.", requestId: "req-stale-deal" } });
  });
});
