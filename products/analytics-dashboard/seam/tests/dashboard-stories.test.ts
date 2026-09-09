import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

const metrics = ["sessions", "signups", "orders", "revenue"] as const;
const channels = ["direct", "organic", "paid", "partner"];
const regions = ["north", "south", "west"];

function sampleMetrics() {
  const rows = ["external_id,occurred_at,metric,value,channel,region"];
  const totals = new Map<string, number>();
  const start = new Date("2026-06-05T08:00:00Z");
  for (let day = 0; day < 90; day += 1) {
    for (let slot = 0; slot < 10; slot += 1) {
      const index = day * 10 + slot;
      const metric = metrics[index % 4];
      const occurred = new Date(start);
      occurred.setUTCDate(start.getUTCDate() + day);
      occurred.setUTCMinutes(slot * 47);
      const value = metric === "sessions" ? 100 + day + slot : metric === "signups" ? 20 + slot : metric === "orders" ? 5 + slot : 700 + day * 5 + slot * 10;
      const dayKey = occurred.toISOString().slice(0, 10);
      totals.set(`${dayKey}:${metric}`, (totals.get(`${dayKey}:${metric}`) ?? 0) + value);
      rows.push(`seam-metric-${String(index + 1).padStart(4, "0")},${occurred.toISOString()},${metric},${value},${channels[(day + slot) % 4]},${regions[(day * 2 + slot) % 3]}`);
    }
  }
  return { csv: rows.join("\n"), totals };
}

function sum(values: Array<{ value: number }>) {
  return values.reduce((total, item) => total + item.value, 0);
}

test("metric CSV, saved filters, comparison math, and concurrent edits work over the wire", async () => {
  const fixture = sampleMetrics();
  const form = new FormData();
  form.set("file", new File([fixture.csv], "sample-metrics.csv", { type: "text/csv" }));
  const ingested = await fetch(`${base}/api/ingestions`, {
    method: "POST",
    headers: { "Idempotency-Key": "dashboard-metrics-900" },
    body: form,
  });
  assert.equal(ingested.status, 201);
  const run = await ingested.json();
  assert.deepEqual(
    { accepted: run.data.acceptedCount, rejected: run.data.rejectedCount, duplicates: run.data.duplicateCount },
    { accepted: 900, rejected: 0, duplicates: 0 },
  );

  const currentTotal = (fixture.totals.get("2026-09-01:revenue") ?? 0) + (fixture.totals.get("2026-09-02:revenue") ?? 0);
  const previousTotal = (fixture.totals.get("2026-08-30:revenue") ?? 0) + (fixture.totals.get("2026-08-31:revenue") ?? 0);
  const comparison = await fetch(`${base}/api/metrics/revenue?start=2026-09-01T00%3A00%3A00Z&end=2026-09-02T23%3A59%3A59Z&compare=previous_period`).then((response) => response.json());
  assert.equal(comparison.data.total, currentTotal);
  assert.equal(comparison.data.previousTotal, previousTotal);
  assert.equal(comparison.data.deltaPercentage, Number((((currentTotal - previousTotal) / previousTotal) * 100).toFixed(4)));
  assert.equal(sum(comparison.data.points), currentTotal);
  assert.equal(sum(comparison.data.breakdown), currentTotal);

  const dashboards = await fetch(`${base}/api/dashboards`).then((response) => response.json());
  assert.equal(dashboards.data.length, 3);
  const executive = await fetch(`${base}/api/dashboards/dashboard-executive`).then((response) => response.json());
  assert.deepEqual(executive.data.layout, ["sessions", "signups", "orders", "revenue"]);
  for (const metric of executive.data.layout) {
    const search = new URLSearchParams({ start: executive.data.start, end: executive.data.end, compare: executive.data.compare });
    const aggregate = await fetch(`${base}/api/metrics/${metric}?${search}`).then((response) => response.json());
    assert.equal(sum(aggregate.data.points), aggregate.data.total);
    assert.equal(sum(aggregate.data.breakdown), aggregate.data.total);
    assert.equal(
      aggregate.data.deltaPercentage,
      Number((((aggregate.data.total - aggregate.data.previousTotal) / aggregate.data.previousTotal) * 100).toFixed(4)),
    );
  }

  const update = { ...executive.data, name: "Executive pulse · reconciled", expectedVersion: executive.data.version };
  delete update.id;
  delete update.version;
  const saved = await fetch(`${base}/api/dashboards/dashboard-executive`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(update),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).data.version, 2);
  const stale = await fetch(`${base}/api/dashboards/dashboard-executive`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(update),
  });
  assert.equal(stale.status, 409);
  const error = await stale.json();
  assert.deepEqual(Object.keys(error), ["error"]);
  assert.equal(error.error.code, "concurrent_edit");
  assert.equal(typeof error.error.requestId, "string");
});
