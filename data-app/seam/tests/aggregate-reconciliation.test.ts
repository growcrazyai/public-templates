import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

test("aggregate totals reconcile to accepted seam run rows", async () => {
  const [summary, series, breakdown, runs] = await Promise.all([
    fetch(`${base}/api/aggregates/summary`).then((response) => response.json()),
    fetch(`${base}/api/aggregates/timeseries`).then((response) => response.json()),
    fetch(`${base}/api/aggregates/breakdown`).then((response) => response.json()),
    fetch(`${base}/api/runs`).then((response) => response.json()),
  ]);
  const accepted = runs.data.filter((run: { id: string; fileName: string }) => run.id.startsWith("run-") && ["sample-events.csv", "sample-events-mixed.csv"].includes(run.fileName)).reduce((sum: number, run: { acceptedCount: number }) => sum + run.acceptedCount, 0);
  const seriesTotal = series.data.reduce((sum: number, point: { eventCount: number }) => sum + point.eventCount, 0);
  const categoryTotal = breakdown.data.reduce((sum: number, point: { eventCount: number }) => sum + point.eventCount, 0);
  assert.equal(summary.data.eventCount, 632);
  assert.equal(accepted, summary.data.eventCount);
  assert.equal(seriesTotal, summary.data.eventCount);
  assert.equal(categoryTotal, summary.data.eventCount);
  assert.deepEqual(breakdown.meta, { unit: "events" });

  const firstPage = await fetch(`${base}/api/events?sort=value_desc&limit=50`).then((response) => response.json());
  assert.equal(firstPage.data.length, 50);
  assert.equal(firstPage.pageInfo.hasMore, true);
  assert.equal(typeof firstPage.pageInfo.nextCursor, "string");
  const secondPage = await fetch(`${base}/api/events?sort=value_desc&limit=50&cursor=${encodeURIComponent(firstPage.pageInfo.nextCursor)}`).then((response) => response.json());
  assert.equal(secondPage.data.length, 50);
  assert.equal(new Set([...firstPage.data, ...secondPage.data].map((event: { id: string }) => event.id)).size, 100);
  assert.ok(firstPage.data.every((event: { value: number }, index: number, rows: { value: number }[]) => index === 0 || rows[index - 1].value >= event.value));
});
