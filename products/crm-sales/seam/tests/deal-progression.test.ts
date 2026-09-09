import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("a deal progresses once, records activity, and rejects a stale copy", async () => {
  const deals = await json("/api/deals?stage=lead&page=1&sort=value-desc");
  expect(deals.pageInfo.total).toBeGreaterThan(0);
  const deal = deals.data[0];
  const company = await json(`/api/companies/${deal.companyId}`);
  const contact = await json(`/api/contacts/${deal.contactId}`);
  expect(deal.companyName).toBe(company.data.name);
  expect(deal.contactName).toBe(contact.data.name);

  const progressed = await json(`/api/deals/${deal.id}/stage`, {
    method: "PATCH",
    body: JSON.stringify({ stage: "qualified", updatedAt: deal.updatedAt, actorName: "Avery Stone" }),
  });
  expect(progressed.data.stage).toBe("qualified");

  const activities = await json(`/api/activities?recordType=deal&recordId=${deal.id}&page=1&sort=occurred-desc`);
  expect(activities.data[0]).toMatchObject({ recordId: deal.id, kind: "note", actorName: "Avery Stone" });

  const call = await json("/api/activities", { method: "POST", body: JSON.stringify({ recordType: "deal", recordId: deal.id, kind: "call", summary: "Confirmed the security review for Thursday afternoon.", actorName: "Morgan Lee" }) }, 201);
  expect(call.data).toMatchObject({ recordId: deal.id, kind: "call", actorName: "Morgan Lee" });

  const stale = await fetch(new URL(`/api/deals/${deal.id}/stage`, baseUrl), {
    method: "PATCH",
    headers: { "content-type": "application/json", "x-request-id": "seam-stale-deal" },
    body: JSON.stringify({ stage: "qualified", updatedAt: deal.updatedAt, actorName: "Avery Stone" }),
  });
  expect(stale.status).toBe(409);
  expect(await stale.json()).toEqual({ error: { code: "DEAL_CONFLICT", message: "This deal changed after you opened it. Load the current stage and try again.", requestId: "seam-stale-deal" } });
});

async function json(path: string, init?: RequestInit, status = 200): Promise<any> {
  const response = await fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers } });
  expect(response.status).toBe(status);
  return response.json();
}
