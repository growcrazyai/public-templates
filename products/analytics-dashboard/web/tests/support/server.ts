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

export const dashboards = {
  data: [
    {
      id: "dashboard-executive",
      name: "Executive pulse",
      description: "Sessions, signups, orders, and revenue across every channel",
      start: "2026-07-31T00:00:00Z",
      end: "2026-08-29T23:59:59Z",
      compare: "previous_period",
      channel: null,
      region: null,
      layout: ["sessions", "signups", "orders", "revenue"],
      version: 1,
    },
    {
      id: "dashboard-acquisition",
      name: "Organic acquisition",
      description: "The organic path from sessions to completed orders",
      start: "2026-07-31T00:00:00Z",
      end: "2026-08-29T23:59:59Z",
      compare: "previous_period",
      channel: "organic",
      region: null,
      layout: ["sessions", "signups", "orders", "revenue"],
      version: 1,
    },
    {
      id: "dashboard-north",
      name: "North revenue review",
      description: "Commercial activity for the north operating region",
      start: "2026-07-31T00:00:00Z",
      end: "2026-08-29T23:59:59Z",
      compare: "previous_period",
      channel: null,
      region: "north",
      layout: ["revenue", "orders", "signups", "sessions"],
      version: 1,
    },
  ],
  pageInfo: { nextCursor: null, hasMore: false },
};

const metricValues = {
  sessions: { total: 12450, previous: 11800, delta: 5.5085 },
  signups: { total: 2100, previous: 2000, delta: 5 },
  orders: { total: 690, previous: 720, delta: -4.1667 },
  revenue: { total: 89250, previous: 85000, delta: 5 },
};

function metricFixture(metric: keyof typeof metricValues) {
  const value = metricValues[metric];
  return {
    data: {
      metric,
      unit: metric === "revenue" ? "USD" : metric,
      total: value.total,
      previousTotal: value.previous,
      deltaPercentage: value.delta,
      points: Array.from({ length: 30 }, (_, index) => ({
        bucket: `2026-08-${String(index + 1).padStart(2, "0")}`,
        value: value.total / 30,
        partial: index === 29,
      })),
      breakdown: ["direct", "organic", "paid", "partner"].map((dimension, index) => ({
        dimension,
        value: value.total * [0.22, 0.31, 0.29, 0.18][index],
      })),
      period: {
        start: "2026-07-31T00:00:00Z",
        end: "2026-08-29T23:59:59Z",
        comparisonStart: "2026-07-01T00:00:00Z",
        comparisonEnd: "2026-07-30T23:59:59Z",
        bucketTimezone: "UTC",
        interval: "day",
      },
    },
  };
}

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
  http.get("/api/dashboards", () => HttpResponse.json(dashboards)),
  http.get("/api/dashboards/:id", ({ params }) => {
    const dashboard = dashboards.data.find((item) => item.id === params.id);
    return dashboard
      ? HttpResponse.json({ data: dashboard })
      : HttpResponse.json({ error: { code: "not_found", message: "Dashboard not found", requestId: "request-fixture" } }, { status: 404 });
  }),
  http.put("/api/dashboards/:id", async ({ params, request }) => {
    const dashboard = dashboards.data.find((item) => item.id === params.id)!;
    const body = (await request.json()) as { name: string };
    return HttpResponse.json({ data: { ...dashboard, name: body.name, version: 2 } });
  }),
  http.get("/api/metrics/:metric", ({ params }) =>
    HttpResponse.json(metricFixture(params.metric as keyof typeof metricValues)),
  ),
);
