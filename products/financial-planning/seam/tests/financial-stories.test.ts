import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

type Page = { data: { id: string }[]; pageInfo: { nextCursor: string | null; hasMore: boolean } };
type Statement = {
  data: {
    rows: { category: string; kind: "income" | "expense"; total: number }[];
    totals: { income: number; expenses: number; net: number };
  };
};

async function transactionCount() {
  let cursor: string | null = null;
  let total = 0;
  do {
    const suffix: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
    const response = await fetch(`${base}/api/transactions?limit=100${suffix}`);
    assert.equal(response.status, 200);
    const page = await response.json() as Page;
    total += page.data.length;
    cursor = page.pageInfo.nextCursor;
  } while (cursor);
  return total;
}

async function report(month: string) {
  const response = await fetch(`${base}/api/reports/monthly?month=${month}`);
  assert.equal(response.status, 200);
  return await response.json() as Statement;
}

test("transaction ingest reconciles budgets, statement CSV, and the named projection", async () => {
  assert.equal(await transactionCount(), 700);
  const before = await report("2026-08");
  const budgetsBeforeResponse = await fetch(`${base}/api/budgets?month=2026-08`);
  assert.equal(budgetsBeforeResponse.status, 200);
  const budgetsBefore = await budgetsBeforeResponse.json();
  assert.equal(budgetsBefore.data.length, 9);

  const csv = [
    "external_id,date,category,amount,account",
    "seam-fin-income,2026-08-30,salary,1000,operating",
    "seam-fin-housing,2026-08-30,housing,-400,operating",
    "seam-fin-refund,2026-08-30,housing,50,operating",
    "seam-fin-software,2026-08-30,software,-100,reserve",
  ].join("\n");
  const form = new FormData();
  form.set("file", new File([csv], "seam-actuals.csv", { type: "text/csv" }));
  const ingest = await fetch(`${base}/api/ingestions`, {
    method: "POST",
    headers: { "Idempotency-Key": "seam-financial-actuals" },
    body: form,
  });
  assert.equal(ingest.status, 201);
  const run = await ingest.json();
  assert.deepEqual(
    { accepted: run.data.acceptedCount, rejected: run.data.rejectedCount, duplicates: run.data.duplicateCount },
    { accepted: 4, rejected: 0, duplicates: 0 },
  );
  assert.equal(await transactionCount(), 704);

  const after = await report("2026-08");
  assert.equal(after.data.totals.income, before.data.totals.income + 1000);
  assert.equal(after.data.totals.expenses, before.data.totals.expenses + 450);
  assert.equal(after.data.totals.net, before.data.totals.net + 550);
  assert.equal(
    after.data.rows.filter((row) => row.kind === "income").reduce((sum, row) => sum + row.total, 0),
    after.data.totals.income,
  );
  assert.equal(
    after.data.rows.filter((row) => row.kind === "expense").reduce((sum, row) => sum + row.total, 0),
    after.data.totals.expenses,
  );

  const budgetsAfter = await fetch(`${base}/api/budgets?month=2026-08`).then((response) => response.json());
  for (const category of ["housing", "software"]) {
    const oldRow = budgetsBefore.data.find((row: { category: string }) => row.category === category);
    const newRow = budgetsAfter.data.find((row: { category: string }) => row.category === category);
    const delta = category === "housing" ? 350 : 100;
    assert.equal(newRow.actual, oldRow.actual + delta);
    assert.equal(newRow.variance, oldRow.variance - delta);
  }

  const csvResponse = await fetch(`${base}/api/reports/monthly.csv?month=2026-08`);
  assert.equal(csvResponse.status, 200);
  assert.match(csvResponse.headers.get("content-type") ?? "", /text\/csv/);
  const statementCsv = await csvResponse.text();
  assert.match(statementCsv, new RegExp(`total_income,,${after.data.totals.income.toFixed(2)}`));
  assert.match(statementCsv, new RegExp(`total_expenses,,${after.data.totals.expenses.toFixed(2)}`));

  const reports = await Promise.all(["2026-06", "2026-07", "2026-08"].map(report));
  const expectedProjection = Number((reports.reduce((sum, item) => sum + item.data.totals.net, 0) / 3).toFixed(2));
  const forecastResponse = await fetch(`${base}/api/forecasts`);
  assert.equal(forecastResponse.status, 200);
  const forecast = await forecastResponse.json();
  assert.equal(forecast.data.method, "Trailing 3-month average");
  assert.equal(forecast.data.points.length, 12);
  const projected = forecast.data.points.filter((point: { status: string }) => point.status === "projected");
  assert.equal(projected.length, 3);
  assert.ok(projected.every((point: { projection: number }) => point.projection === expectedProjection));
});

test("budget updates reject a stale row version", async () => {
  const response = await fetch(`${base}/api/budgets?month=2026-08`);
  const collection = await response.json();
  const row = collection.data.find((item: { category: string }) => item.category === "software");
  const update = await fetch(`${base}/api/budgets/2026-08/software`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount: row.amount + 25, expectedVersion: row.version }),
  });
  assert.equal(update.status, 200);
  assert.equal((await update.json()).data.version, row.version + 1);

  const stale = await fetch(`${base}/api/budgets/2026-08/software`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount: row.amount + 50, expectedVersion: row.version }),
  });
  assert.equal(stale.status, 409);
  const error = await stale.json();
  assert.equal(error.error.code, "concurrent_edit");
});
