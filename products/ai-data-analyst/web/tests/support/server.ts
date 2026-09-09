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

export const askAnswer = {
  id: "ask-001",
  question: "What is total revenue?",
  status: "complete" as const,
  narrative: "Total revenue is 74,700.0 source units across 600 accepted events.",
  queryText: "SELECT SUM(value) FROM events",
  chartType: "metric" as const,
  data: [{ label: "Total revenue", value: 74_700, note: null }],
  citations: [
    {
      glossaryId: "glossary-revenue",
      term: "revenue",
      definition: "The sum of accepted event value in source units.",
      measure: "SUM(events.value)",
      similarity: 0.96,
    },
    {
      glossaryId: "glossary-total",
      term: "total value",
      definition: "The sum of value across accepted events in the current filter context.",
      measure: "SUM(events.value)",
      similarity: 0.88,
    },
  ],
  createdAt: "2026-09-03T08:00:00Z",
};

export const answers = {
  data: Array.from({ length: 8 }, (_, index) => ({
    ...askAnswer,
    id: `ask-${String(index + 1).padStart(3, "0")}`,
    question:
      [
        "What is total revenue?",
        "How many events were recorded by category?",
        "How did event volume change over time?",
        "What is average revenue per event?",
        "Which category has the most activity?",
        "How many accepted events are there?",
        "Show repair activity over time.",
        "Compare handoff and inspection activity.",
      ][index] ?? askAnswer.question,
  })),
  pageInfo: { nextCursor: null, hasMore: false },
};

let providerFailureSeen = false;

function stream(payload: unknown) {
  const events = [
    ["status", { state: "grounding", message: "Resolving metric glossary" }],
    ["status", { state: "querying", message: "Running bounded aggregate query" }],
    ["token", { text: "Total revenue is 74,700.0 source units " }],
    ["token", { text: "across 600 accepted events." }],
    ["answer", payload],
  ];
  return events
    .map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    .join("");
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
  http.get("/api/ask", () => HttpResponse.json(answers)),
  http.get("/api/ask/:id", ({ params }) =>
    HttpResponse.json({ data: { ...askAnswer, id: String(params.id) } }),
  ),
  http.post("/api/ask", async ({ request }) => {
    const body = (await request.json()) as { question: string };
    if (body.question === "simulate provider error for revenue" && !providerFailureSeen) {
      providerFailureSeen = true;
      return HttpResponse.json(
        {
          error: {
            code: "provider_error",
            message: "The analysis provider did not return an answer",
            requestId: "test-request",
          },
        },
        { status: 503 },
      );
    }
    const answer = body.question.includes("office wall")
      ? {
          ...askAnswer,
          question: body.question,
          status: "unanswerable" as const,
          narrative: "I can't ground this question in the accepted event record.",
          queryText: "No query ran: no supported glossary measure resolved.",
          chartType: "none" as const,
          data: [],
          citations: [],
        }
      : { ...askAnswer, question: body.question };
    return new HttpResponse(stream(answer), { headers: { "content-type": "text/event-stream" } });
  }),
);
