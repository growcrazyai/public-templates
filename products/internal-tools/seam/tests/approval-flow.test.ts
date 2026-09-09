import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("a request moves from draft through approval with durable audit history", async () => {
  const created = await json("/api/requests", {
    method: "POST",
    body: JSON.stringify({
      title: "Replace the receiving label printer",
      type: "purchase",
      description: "The current printer skips labels during the morning receiving batch.",
      requesterName: "Mira Patel",
      costCenter: "Warehouse",
      amount: 680,
      approverId: "67b000000000000000000001",
    }),
  }, 201);

  const id = created.data.id as string;
  const submitted = await transition(id, { action: "submit", actorId: "requester-mira", actorName: "Mira Patel", note: "Quotes attached." });
  const approved = await transition(id, { action: "approve", actorId: "67b000000000000000000001", actorName: "Leah Chen", note: "Approved within equipment budget." });
  expect(submitted.data.status).toBe("submitted");
  expect(approved.data.status).toBe("approved");

  const conflict = await fetch(new URL(`/api/requests/${id}/transition`, baseUrl), {
    method: "POST",
    headers: { "content-type": "application/json", "x-request-id": "seam-transition-conflict" },
    body: JSON.stringify({ action: "reject", actorId: "67b000000000000000000001", actorName: "Leah Chen" }),
  });
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toEqual({
    error: {
      code: "REQUEST_TRANSITION_CONFLICT",
      message: "Approved requests can only be archived.",
      requestId: "seam-transition-conflict",
    },
  });

  const detail = await json(`/api/requests/${id}`);
  expect(detail.data.auditTrail.map((entry: { action: string }) => entry.action)).toEqual(["created", "submitted", "approved"]);
  const queue = await json("/api/requests?status=submitted&approverId=67b000000000000000000001&sort=updated-desc&page=1");
  expect(queue.data.every((item: { status: string; approver: { id: string } }) => item.status === "submitted" && item.approver.id === "67b000000000000000000001")).toBe(true);
});

async function transition(id: string, input: Record<string, string>) {
  return json(`/api/requests/${id}/transition`, { method: "POST", body: JSON.stringify(input) });
}

async function json(path: string, init?: RequestInit, status = 200): Promise<any> {
  const response = await fetch(new URL(path, baseUrl), {
    ...init,
    headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  expect(response.status).toBe(status);
  return response.json();
}
