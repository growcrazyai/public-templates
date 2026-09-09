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
export type Dashboard = Schemas["DashboardPublic"];
export type DashboardUpdate = Schemas["DashboardUpdate"];
export type MetricAggregate = Schemas["MetricAggregate"];
export type MetricName = MetricAggregate["metric"];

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
const metricNameSchema = z.enum(["sessions", "signups", "orders", "revenue"]);
const dashboardSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  start: z.string(),
  end: z.string(),
  compare: z.enum(["none", "previous_period"]),
  channel: z.enum(["direct", "organic", "paid", "partner"]).nullable().optional(),
  region: z.enum(["north", "south", "west"]).nullable().optional(),
  layout: z.array(metricNameSchema),
  version: z.number().int(),
}) satisfies z.ZodType<Dashboard>;
const metricAggregateSchema = z.object({
  metric: metricNameSchema,
  unit: z.string(),
  total: z.number(),
  previousTotal: z.number().nullable(),
  deltaPercentage: z.number().nullable(),
  points: z.array(
    z.object({ bucket: z.string(), value: z.number(), partial: z.boolean() }),
  ),
  breakdown: z.array(z.object({ dimension: z.string(), value: z.number() })),
  period: z.object({
    start: z.string().nullable(),
    end: z.string().nullable(),
    comparisonStart: z.string().nullable(),
    comparisonEnd: z.string().nullable(),
    bucketTimezone: z.string(),
    interval: z.string(),
  }),
}) satisfies z.ZodType<MetricAggregate>;
const pageInfoSchema = z.object({
  nextCursor: z.string().nullable().optional(),
  hasMore: z.boolean(),
});
const dataEnvelope = <T extends z.ZodType>(schema: T) => z.object({ data: schema });
const collectionEnvelope = <T extends z.ZodType>(schema: T) =>
  z.object({ data: z.array(schema), pageInfo: pageInfoSchema });

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiUrl}${path}`, init);
  const payload: unknown = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const detail = z
      .object({ error: z.object({ code: z.string(), message: z.string() }) })
      .safeParse(payload);
    throw new ApiError(
      detail.success ? detail.data.error.message : "The data request failed",
      detail.success ? detail.data.error.code : "request_failed",
      response.status,
    );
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
  dashboards: () => request("/api/dashboards", collectionEnvelope(dashboardSchema)),
  dashboard: (id: string) =>
    request(`/api/dashboards/${encodeURIComponent(id)}`, dataEnvelope(dashboardSchema)),
  updateDashboard: (id: string, update: DashboardUpdate) =>
    request(`/api/dashboards/${encodeURIComponent(id)}`, dataEnvelope(dashboardSchema), {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(update),
    }),
  metric: (metric: MetricName, search = "") =>
    request(`/api/metrics/${metric}${search}`, dataEnvelope(metricAggregateSchema), {
      cache: "no-cache",
    }),
};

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
