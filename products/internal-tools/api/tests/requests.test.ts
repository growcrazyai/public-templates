import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { createMemoryRequestRepository } from "../src/requests/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";
import { approverFixture, requestsFixture } from "../src/seed/requests-fixture.js";

function testApp() {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    requests: createMemoryRequestRepository(requestsFixture),
  });
}

describe("request workflow", () => {
  it("seeds twenty typed requests across every lifecycle state and filters the approval queue", async () => {
    const app = testApp();
    const all = await request(app).get("/api/requests?sort=updated-desc&page=1");
    const submittedPurchases = await request(app).get("/api/requests?status=submitted&type=purchase&sort=updated-desc&page=1");
    const approverQueue = await request(app).get(`/api/requests?status=submitted&approverId=${approverFixture[0]!.id}&sort=updated-desc&page=1`);

    expect(all.status).toBe(200);
    expect(all.body.pageInfo.total).toBe(20);
    expect(new Set(requestsFixture.map((item) => item.status))).toEqual(new Set(["draft", "submitted", "approved", "rejected", "archived"]));
    expect(new Set(requestsFixture.map((item) => item.type))).toEqual(new Set(["expense", "access", "purchase"]));
    expect(submittedPurchases.body.data.every((item: { status: string; type: string }) => item.status === "submitted" && item.type === "purchase")).toBe(true);
    expect(approverQueue.body.data.every((item: { approver: { id: string } }) => item.approver.id === approverFixture[0]!.id)).toBe(true);
  });

  it("creates a draft with its first audit entry", async () => {
    const response = await request(testApp()).post("/api/requests").send({
      title: "Temporary warehouse access",
      type: "access",
      description: "Provide badge access for the inventory count on Friday.",
      requesterName: "Mira Patel",
      costCenter: "Operations",
      approverId: approverFixture[0]!.id,
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ status: "draft", title: "Temporary warehouse access" });
    expect(response.body.data.auditTrail).toEqual([
      expect.objectContaining({ action: "created", toStatus: "draft", actorName: "Mira Patel" }),
    ]);
  });

  it("submits and approves a request while preserving ordered audit history", async () => {
    const app = testApp();
    const draft = requestsFixture.find((item) => item.status === "draft")!;
    const submitted = await request(app)
      .post(`/api/requests/${draft.id}/transition`)
      .send({ action: "submit", actorId: "requester-mira", actorName: "Mira Patel", note: "Ready for review." });
    const approved = await request(app)
      .post(`/api/requests/${draft.id}/transition`)
      .send({ action: "approve", actorId: draft.approver.id, actorName: draft.approver.name, note: "Budget confirmed." });
    const detail = await request(app).get(`/api/requests/${draft.id}`);

    expect(submitted.status).toBe(200);
    expect(submitted.body.data.status).toBe("submitted");
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe("approved");
    expect(detail.body.data.auditTrail.slice(-2).map((entry: { action: string }) => entry.action)).toEqual(["submitted", "approved"]);
  });

  it("returns the canonical 409 envelope for an illegal transition", async () => {
    const app = testApp();
    const approved = requestsFixture.find((item) => item.status === "approved")!;
    const response = await request(app)
      .post(`/api/requests/${approved.id}/transition`)
      .set("x-request-id", "req-illegal-transition")
      .send({ action: "reject", actorId: approved.approver.id, actorName: approved.approver.name });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: "REQUEST_TRANSITION_CONFLICT",
        message: "Approved requests can only be archived.",
        requestId: "req-illegal-transition",
      },
    });
  });

  it("rejects approval by someone other than the assigned approver", async () => {
    const submitted = requestsFixture.find((item) => item.status === "submitted" && item.approver.id === approverFixture[0]!.id)!;
    const other = approverFixture[1]!;
    const response = await request(testApp())
      .post(`/api/requests/${submitted.id}/transition`)
      .send({ action: "approve", actorId: other.id, actorName: other.name });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("APPROVER_MISMATCH");
  });
});
