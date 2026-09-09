import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

function assertError(payload: unknown, code: string, fields = false) {
  assert.equal(typeof payload, "object");
  const error = (payload as { error: Record<string, unknown> }).error;
  assert.equal(error.code, code);
  assert.equal(typeof error.message, "string");
  assert.equal(typeof error.requestId, "string");
  if (fields) assert.equal(typeof error.fields, "object");
  assert.deepEqual(Object.keys(payload as object), ["error"]);
}

test("400, 404, and duplicate-idempotency 409 use the canonical error envelope", async () => {
  const invalid = new FormData();
  invalid.set("file", new File(["{}"], "events.json", { type: "application/json" }));
  const badResponse = await fetch(`${base}/api/ingestions`, { method: "POST", headers: { "Idempotency-Key": "bad-type-key" }, body: invalid });
  assert.equal(badResponse.status, 400);
  assertError(await badResponse.json(), "validation_error", true);

  const missingResponse = await fetch(`${base}/api/events/not-a-real-event`);
  assert.equal(missingResponse.status, 404);
  assertError(await missingResponse.json(), "not_found");

  const csv = "external_id,occurred_at,name,category,region,value\nseam-0001,2026-06-01T08:00:00Z,Existing checkpoint,handoff,north,10";
  const post = () => { const form = new FormData(); form.set("file", new File([csv], "idempotent.csv", { type: "text/csv" })); return fetch(`${base}/api/ingestions`, { method: "POST", headers: { "Idempotency-Key": "seam-conflict-key" }, body: form }); };
  assert.equal((await post()).status, 201);
  const conflict = await post();
  assert.equal(conflict.status, 409);
  assertError(await conflict.json(), "idempotency_conflict");
});
