import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const summary = {
  data: {
    eventCount: 600,
    totalValue: 74_700,
    averageValue: 124.5,
    freshnessAt: "2026-08-29T16:00:00Z",
  },
};
export const timeseries = {
  data: Array.from({ length: 12 }, (_, index) => ({
    bucket: `2026-08-${String(index + 1).padStart(2, "0")}T00:00:00Z`,
    eventCount: index === 3 ? 0 : 5 + index,
    partial: index === 11,
  })),
  meta: { bucketTimezone: "UTC", interval: "day", unit: "events" },
};
export const breakdown = {
  data: ["handoff", "inspection", "repair", "review"].map((category, index) => ({
    category,
    eventCount: 120 + index * 20,
  })),
  meta: { unit: "events" },
};
export const runs = {
  data: [
    {
      id: "seed-run-4",
      fileName: "field-batch-4.csv",
      status: "partially-succeeded",
      totalCount: 44,
      acceptedCount: 36,
      rejectedCount: 5,
      duplicateCount: 3,
      startedAt: "2026-09-01T08:00:00Z",
      completedAt: "2026-09-01T08:00:18Z",
      stages: [],
    },
    {
      id: "seed-run-3",
      fileName: "sample-events.csv",
      status: "succeeded",
      totalCount: 600,
      acceptedCount: 600,
      rejectedCount: 0,
      duplicateCount: 0,
      startedAt: "2026-09-02T08:00:00Z",
      completedAt: "2026-09-02T08:00:18Z",
      stages: [],
    },
  ],
  pageInfo: { nextCursor: null, hasMore: false },
};

export const runDetail = {
  data: {
    ...runs.data[0],
    stages: [
      { name: "Upload received", status: "complete", at: "2026-09-01T08:00:01Z" },
      { name: "Rows validated", status: "complete", at: "2026-09-01T08:00:08Z" },
      { name: "Events persisted", status: "complete", at: "2026-09-01T08:00:16Z" },
    ],
    rejectedRows: [
      {
        rowNumber: 8,
        field: "occurred_at",
        code: "invalid_datetime",
        message: "Use an ISO 8601 timestamp",
        raw: { occurred_at: "yesterday" },
      },
      {
        rowNumber: 19,
        field: "value",
        code: "invalid_number",
        message: "Use a non-negative number",
        raw: { value: "-4" },
      },
    ],
  },
};

export const events = {
  data: Array.from({ length: 20 }, (_, index) => ({
    id: `event-${index}`,
    externalId: `checkpoint-${index}`,
    occurredAt: `2026-08-${String(20 - index).padStart(2, "0")}T10:00:00Z`,
    name: `Measured checkpoint ${index}`,
    category: (["handoff", "inspection", "repair", "review"] as const)[index % 4],
    region: (["north", "south", "west"] as const)[index % 3],
    value: 90 + index,
  })),
  pageInfo: { nextCursor: "next-keyset", hasMore: true },
};

const budgetActuals = {
  salary: 24_500,
  consulting: 6_980,
  housing: 9_500,
  groceries: 1_700,
  transport: 950,
  utilities: 1_600,
  insurance: 850,
  software: 740,
  travel: 1_900,
};
const budgetTargets = {
  salary: 25_000,
  consulting: 5_000,
  housing: 9_500,
  groceries: 1_500,
  transport: 900,
  utilities: 1_300,
  insurance: 850,
  software: 700,
  travel: 1_800,
};
const income = new Set(["salary", "consulting"]);
export const budgets = {
  data: Object.keys(budgetTargets).map((category) => {
    const kind = income.has(category) ? "income" : "expense";
    const amount = budgetTargets[category as keyof typeof budgetTargets];
    const actual = budgetActuals[category as keyof typeof budgetActuals];
    return { month: "2026-08", category, kind, amount, actual, variance: kind === "income" ? actual - amount : amount - actual, version: 1 };
  }),
  pageInfo: { nextCursor: null, hasMore: false },
};
export const forecast = {
  data: {
    method: "Trailing 3-month average",
    unit: "USD",
    points: [
      ...["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08"].map((month, index) => ({ month, actual: 11_500 + index * 340, projection: null, status: "actual" })),
      ...["2026-09", "2026-10", "2026-11"].map((month) => ({ month, actual: null, projection: 14_126.67, status: "projected" })),
    ],
  },
};
export const statement = {
  data: {
    month: "2026-08",
    rows: budgets.data.map((row) => ({ category: row.category, kind: row.kind, total: row.actual })),
    totals: { income: 31_480, expenses: 17_240, net: 14_240 },
  },
};
export const transactions = {
  data: Array.from({ length: 20 }, (_, index) => ({
    id: `transaction-${index}`,
    externalId: `posted-${index}`,
    date: `2026-08-${String((index % 28) + 1).padStart(2, "0")}`,
    category: (["salary", "consulting", "housing", "groceries", "transport", "utilities", "insurance", "software", "travel"] as const)[index % 9],
    amount: index % 9 < 2 ? 1200 + index * 25 : -(40 + index * 7),
    account: (index % 2 ? "reserve" : "operating") as "reserve" | "operating",
  })),
  pageInfo: { nextCursor: "next-transactions", hasMore: true },
};

export const server = setupServer(
  http.get("/api/aggregates/summary", () => HttpResponse.json(summary)),
  http.get("/api/aggregates/timeseries", () => HttpResponse.json(timeseries)),
  http.get("/api/aggregates/breakdown", () => HttpResponse.json(breakdown)),
  http.get("/api/runs", () => HttpResponse.json(runs)),
  http.get("/api/runs/:id", () => HttpResponse.json(runDetail)),
  http.post("/api/runs/:id/retry", () =>
    HttpResponse.json({ data: { ...runDetail.data, status: "retrying" } }),
  ),
  http.get("/api/events", () => HttpResponse.json(events)),
  http.get("/api/events/:id", ({ params }) =>
    HttpResponse.json({ data: { ...events.data[0], id: String(params.id) } }),
  ),
  http.get("/api/budgets", () => HttpResponse.json(budgets)),
  http.put("/api/budgets/:month/:category", async ({ params, request }) => {
    const row = budgets.data.find((item) => item.category === params.category)!;
    const body = (await request.json()) as { amount: number };
    return HttpResponse.json({ data: { ...row, amount: body.amount, version: 2 } });
  }),
  http.get("/api/forecasts", () => HttpResponse.json(forecast)),
  http.get("/api/reports/monthly", () => HttpResponse.json(statement)),
  http.get("/api/transactions", () => HttpResponse.json(transactions)),
  http.get("/api/transactions/:id", ({ params }) =>
    HttpResponse.json({ data: { ...transactions.data[0], id: String(params.id) } }),
  ),
);
