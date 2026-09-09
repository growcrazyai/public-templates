import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

test("aggregate ETags return 304 and invalidate when accepted data changes", async () => {
  const first = await fetch(`${base}/api/aggregates/summary`);
  const etag = first.headers.get("etag");
  assert.ok(etag);
  assert.match(first.headers.get("cache-control") ?? "", /max-age=30/);
  const unchanged = await fetch(`${base}/api/aggregates/summary`, { headers: { "If-None-Match": etag } });
  assert.equal(unchanged.status, 304);
  assert.equal(await unchanged.text(), "");

  const form = new FormData();
  form.set("file", new File(["external_id,occurred_at,name,category,region,value\nseam-cache-change,2026-08-30T12:00:00Z,Cache change,review,west,77"], "cache-change.csv", { type: "text/csv" }));
  const ingest = await fetch(`${base}/api/ingestions`, { method: "POST", headers: { "Idempotency-Key": "seam-cache-change" }, body: form });
  assert.equal(ingest.status, 201);

  const changed = await fetch(`${base}/api/aggregates/summary`, { headers: { "If-None-Match": etag } });
  assert.equal(changed.status, 200);
  assert.notEqual(changed.headers.get("etag"), etag);
  assert.equal((await changed.json()).data.eventCount, 633);
});
