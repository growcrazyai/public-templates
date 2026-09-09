import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

const categories = ["handoff", "inspection", "repair", "review"];
const regions = ["north", "south", "west"];

function sampleCsv() {
  const rows = ["external_id,occurred_at,name,category,region,value"];
  for (let index = 1; index <= 600; index += 1) {
    const day = String(((index - 1) % 90) + 1);
    const occurred = new Date(`2026-06-01T08:00:00.000Z`);
    occurred.setUTCDate(Number(day));
    rows.push(`seam-${String(index).padStart(4, "0")},${occurred.toISOString()},Measured checkpoint ${index},${categories[(index - 1) % 4]},${regions[(index - 1) % 3]},${10 + ((index - 1) * 17) % 230}`);
  }
  return rows.join("\n");
}

function mixedCsv() {
  const rows = ["external_id,occurred_at,name,category,region,value"];
  for (let index = 1; index <= 32; index += 1) rows.push(`mixed-seam-${index},2026-08-${String(((index - 1) % 28) + 1).padStart(2, "0")}T12:00:00Z,Mixed checkpoint ${index},${categories[(index - 1) % 4]},${regions[(index - 1) % 3]},${20 + index}`);
  rows.push(rows[1], rows[2], rows[3]);
  rows.push("mixed-bad-date,yesterday,Bad date,handoff,north,22");
  rows.push("mixed-bad-value,2026-08-01T12:00:00Z,Bad value,review,south,-4");
  rows.push("mixed-bad-category,2026-08-01T12:00:00Z,Bad category,unknown,west,12");
  rows.push("mixed-bad-region,2026-08-01T12:00:00Z,Bad region,repair,east,12");
  rows.push(",2026-08-01T12:00:00Z,Missing source id,inspection,north,12");
  return rows.join("\n");
}

async function ingest(name: string, csv: string, key: string) {
  const form = new FormData();
  form.set("file", new File([csv], name, { type: "text/csv" }));
  return fetch(`${base}/api/ingestions`, { method: "POST", headers: { "Idempotency-Key": key }, body: form });
}

test("sample ingest changes the computed dashboard and mixed rows preserve exact counts", async () => {
  const before = await fetch(`${base}/api/aggregates/summary`).then((response) => response.json());
  assert.equal(before.data.eventCount, 0);

  const sample = await ingest("sample-events.csv", sampleCsv(), "seam-sample-600");
  assert.equal(sample.status, 201);
  const sampleRun = await sample.json();
  assert.deepEqual({ accepted: sampleRun.data.acceptedCount, rejected: sampleRun.data.rejectedCount, duplicates: sampleRun.data.duplicateCount }, { accepted: 600, rejected: 0, duplicates: 0 });

  const changed = await fetch(`${base}/api/aggregates/summary`).then((response) => response.json());
  assert.equal(changed.data.eventCount, 600);
  assert.ok(changed.data.totalValue > 0);

  const mixed = await ingest("sample-events-mixed.csv", mixedCsv(), "seam-mixed-40");
  assert.equal(mixed.status, 201);
  const mixedRun = await mixed.json();
  assert.deepEqual({ total: mixedRun.data.totalCount, accepted: mixedRun.data.acceptedCount, rejected: mixedRun.data.rejectedCount, duplicates: mixedRun.data.duplicateCount }, { total: 40, accepted: 32, rejected: 5, duplicates: 3 });

  const after = await fetch(`${base}/api/aggregates/summary`).then((response) => response.json());
  const series = await fetch(`${base}/api/aggregates/timeseries?interval=day`).then((response) => response.json());
  assert.equal(after.data.eventCount, 632);
  assert.equal(series.data.reduce((sum: number, point: { eventCount: number }) => sum + point.eventCount, 0), 632);
  assert.deepEqual(series.meta, { bucketTimezone: "UTC", interval: "day", unit: "events" });
});
