import { z } from "zod";
import { env } from "../env";
import type { components } from "./generated/schema";

type Schemas = components["schemas"];
export type EventRecord = Schemas["EventPublic"];
export type RunRecord = Schemas["RunPublic"];
export type RunDetail = Schemas["RunDetail"];
export type Summary = Schemas["Summary"];
export type TimeseriesPoint = Schemas["TimeseriesPoint"];
export type BreakdownPoint = Schemas["BreakdownPoint"];
export type IngestionResult = Schemas["IngestionResult"];
export type AskAnswer = Schemas["AskAnswer"];

const eventSchema = z.object({
  id: z.string(),
  externalId: z.string(),
  occurredAt: z.string(),
  name: z.string(),
  category: z.enum(["handoff", "inspection", "repair", "review"]),
  region: z.enum(["north", "south", "west"]),
  value: z.number(),
}) satisfies z.ZodType<EventRecord>;
const stageSchema = z.object({
  name: z.string(),
  status: z.enum(["pending", "active", "complete", "failed"]),
  at: z.string().nullable().optional(),
});
const runSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  status: z.enum([
    "queued",
    "processing",
    "succeeded",
    "partially-succeeded",
    "failed",
    "retrying",
  ]),
  totalCount: z.number().int(),
  acceptedCount: z.number().int(),
  rejectedCount: z.number().int(),
  duplicateCount: z.number().int(),
  startedAt: z.string(),
  completedAt: z.string().nullable().optional(),
  stages: z.array(stageSchema),
}) satisfies z.ZodType<RunRecord>;
const rejectedRowSchema = z.object({
  rowNumber: z.number().int(),
  field: z.string(),
  code: z.string(),
  message: z.string(),
  raw: z.record(z.string(), z.string()),
});
const runDetailSchema = runSchema.extend({
  rejectedRows: z.array(rejectedRowSchema),
}) satisfies z.ZodType<RunDetail>;
const summarySchema = z.object({
  eventCount: z.number().int(),
  totalValue: z.number(),
  averageValue: z.number(),
  freshnessAt: z.string().nullable(),
}) satisfies z.ZodType<Summary>;
const timeseriesPointSchema = z.object({
  bucket: z.string(),
  eventCount: z.number().int(),
  partial: z.boolean(),
}) satisfies z.ZodType<TimeseriesPoint>;
const breakdownPointSchema = z.object({
  category: z.string(),
  eventCount: z.number().int(),
}) satisfies z.ZodType<BreakdownPoint>;
const pageInfoSchema = z.object({
  nextCursor: z.string().nullable().optional(),
  hasMore: z.boolean(),
});
const answerPointSchema = z.object({
  label: z.string(),
  value: z.number(),
  note: z.string().nullable().optional(),
});
const citationSchema = z.object({
  glossaryId: z.string(),
  term: z.string(),
  definition: z.string(),
  measure: z.string(),
  similarity: z.number(),
});
const askAnswerSchema = z.object({
  id: z.string(),
  question: z.string(),
  status: z.enum(["complete", "unanswerable"]),
  narrative: z.string(),
  queryText: z.string(),
  chartType: z.enum(["bar", "line", "metric", "none"]),
  data: z.array(answerPointSchema),
  citations: z.array(citationSchema),
  createdAt: z.string(),
}) satisfies z.ZodType<AskAnswer>;
const dataEnvelope = <T extends z.ZodType>(schema: T) => z.object({ data: schema });
const collectionEnvelope = <T extends z.ZodType>(schema: T) =>
  z.object({ data: z.array(schema), pageInfo: pageInfoSchema });

async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiUrl}${path}`, init);
  const payload: unknown = await response.json();
  if (!response.ok) {
    const message = z.object({ error: z.object({ message: z.string() }) }).safeParse(payload);
    throw new Error(message.success ? message.data.error.message : "The data request failed");
  }
  return schema.parse(payload);
}

export const api = {
  summary: (search = "") =>
    request(`/api/aggregates/summary${search}`, dataEnvelope(summarySchema), {
      cache: "no-cache",
    }),
  timeseries: (search = "") =>
    request(
      `/api/aggregates/timeseries${search}`,
      z.object({
        data: z.array(timeseriesPointSchema),
        meta: z.object({ bucketTimezone: z.string(), interval: z.string(), unit: z.string() }),
      }),
      { cache: "no-cache" },
    ),
  breakdown: (search = "") =>
    request(
      `/api/aggregates/breakdown${search}`,
      z.object({ data: z.array(breakdownPointSchema), meta: z.object({ unit: z.string() }) }),
      { cache: "no-cache" },
    ),
  runs: () => request("/api/runs", collectionEnvelope(runSchema)),
  run: (id: string) =>
    request(`/api/runs/${encodeURIComponent(id)}`, dataEnvelope(runDetailSchema)),
  retryRun: (id: string) =>
    request(`/api/runs/${encodeURIComponent(id)}/retry`, dataEnvelope(runDetailSchema), {
      method: "POST",
    }),
  events: (search: string) => request(`/api/events${search}`, collectionEnvelope(eventSchema)),
  event: (id: string) =>
    request(`/api/events/${encodeURIComponent(id)}`, dataEnvelope(eventSchema)),
  answers: () => request("/api/ask", collectionEnvelope(askAnswerSchema)),
  answer: (id: string) =>
    request(`/api/ask/${encodeURIComponent(id)}`, dataEnvelope(askAnswerSchema)),
  ask: streamAnswer,
};

type StreamCallbacks = {
  onStatus: (message: string) => void;
  onToken: (text: string) => void;
};

async function streamAnswer(question: string, callbacks: StreamCallbacks): Promise<AskAnswer> {
  const response = await fetch(`${env.apiUrl}/api/ask`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) {
    const payload: unknown = await response.json();
    const failure = z.object({ error: z.object({ message: z.string() }) }).safeParse(payload);
    throw new Error(failure.success ? failure.data.error.message : "The analysis provider failed");
  }
  if (!response.body) throw new Error("The answer stream did not open");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer: AskAnswer | undefined;
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const blocks = buffer.split("\n\n");
    buffer = done ? "" : (blocks.pop() ?? "");
    for (const block of blocks) {
      const event = block.match(/^event: (.+)$/m)?.[1];
      const raw = block.match(/^data: (.+)$/m)?.[1];
      if (!event || !raw) continue;
      const payload: unknown = JSON.parse(raw);
      if (event === "status") {
        const parsed = z.object({ message: z.string() }).parse(payload);
        callbacks.onStatus(parsed.message);
      }
      if (event === "token") {
        const parsed = z.object({ text: z.string() }).parse(payload);
        callbacks.onToken(parsed.text);
      }
      if (event === "answer") answer = askAnswerSchema.parse(payload);
    }
    if (done) break;
  }
  if (!answer) throw new Error("The answer stream ended before a result arrived");
  return answer;
}

export function uploadEvents(
  file: File,
  onProgress: (progress: number) => void,
  idempotencyKey = crypto.randomUUID(),
): Promise<IngestionResult> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${env.apiUrl}/api/ingestions`);
    request.setRequestHeader("Idempotency-Key", idempotencyKey);
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener("load", () => {
      try {
        const payload: unknown = JSON.parse(request.responseText);
        const success = dataEnvelope(runSchema).safeParse(payload);
        if (request.status >= 200 && request.status < 300 && success.success)
          resolve(success.data.data);
        else {
          const failure = z.object({ error: z.object({ message: z.string() }) }).safeParse(payload);
          reject(new Error(failure.success ? failure.data.error.message : "Import failed"));
        }
      } catch {
        reject(new Error("Import response could not be read"));
      }
    });
    request.addEventListener("error", () => reject(new Error("Import connection failed")));
    const form = new FormData();
    form.set("file", file);
    request.send(form);
  });
}
