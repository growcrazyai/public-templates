import { z } from "zod";

import { env } from "@/lib/env";
import type { components } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type PageInfo = components["schemas"]["PageInfo"];
export type NoteInput = Pick<Note, "title" | "body" | "pinned">;
export type Job = components["schemas"]["Job"];
export type ChecklistStep = components["schemas"]["ChecklistStep"];
export type Capture = components["schemas"]["Capture"];

const noteSchema = z.object({
  id: z.string().length(24),
  title: z.string(),
  body: z.string(),
  pinned: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
const pageInfoSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  hasNext: z.boolean(),
});
const jobSchema = z.object({
  id: z.string().length(24),
  site: z.string(),
  address: z.string(),
  windowStart: z.string().datetime(),
  windowEnd: z.string().datetime(),
  status: z.enum(["assigned", "in-progress", "done"]),
  assigneeId: z.string().length(24),
  assigneeName: z.string(),
  updatedAt: z.string().datetime(),
});
const checklistStepSchema = z.object({
  id: z.string().length(24),
  jobId: z.string().length(24),
  position: z.number().int(),
  title: z.string(),
  kind: z.enum(["check", "value", "photo-slot"]),
  value: z.string().nullable(),
  completedAt: z.string().datetime().nullable(),
  completedBy: z.string().nullable(),
  syncState: z.enum(["synced", "pending", "failed"]),
});
const captureSchema = z.object({
  id: z.string().length(24),
  jobId: z.string().length(24),
  stepId: z.string().length(24),
  userId: z.string().length(24),
  note: z.string(),
  photo: z.object({
    fileName: z.string(),
    mimeType: z.enum(["image/jpeg", "image/png"]),
    size: z.number().int(),
  }),
  createdAt: z.string().datetime(),
});
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
    requestId: z.string(),
  }),
});

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = RequestInit & {
  signal?: AbortSignal;
  timeoutMs?: number;
  retryReads?: number;
};

async function request<T>(
  path: string,
  schema: z.ZodType<T> | null,
  options: RequestOptions = {},
): Promise<T> {
  const { signal, timeoutMs = 7_000, retryReads = 1, ...init } = options;
  const attempts = init.method && init.method !== "GET" ? 1 : retryReads + 1;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) controller.abort(signal.reason);
    signal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, timeoutMs);
    try {
      const response = await fetch(`${env.EXPO_PUBLIC_API_BASE_URL}${path}`, {
        ...init,
        headers: {
          Accept: "application/json",
          ...(!(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
          ...init.headers,
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const envelope = errorSchema.safeParse(await response.json().catch(() => null));
        if (envelope.success) {
          throw new ApiError(
            response.status,
            envelope.data.error.code,
            envelope.data.error.message,
            envelope.data.error.fields,
          );
        }
        throw new ApiError(
          response.status,
          "INVALID_RESPONSE",
          `The service returned an unreadable HTTP ${response.status} error.`,
        );
      }
      if (!schema) return undefined as T;
      return schema.parse(await response.json());
    } catch (error) {
      const canRetry =
        attempt + 1 < attempts &&
        !signal?.aborted &&
        !(error instanceof ApiError && error.status < 500);
      if (!canRetry) throw error;
      await abortableDelay(250 * 2 ** attempt, signal);
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }
  throw new Error("Unreachable request state");
}

export async function listNotes(
  { page = 1, q = "", sort = "updated-desc" }: { page?: number; q?: string; sort?: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ page: String(page), q, sort });
  return request(
    `/api/notes?${query}`,
    z.object({ data: z.array(noteSchema), pageInfo: pageInfoSchema }),
    {
      ...(signal ? { signal } : {}),
    },
  );
}

export function getNote(id: string, signal?: AbortSignal) {
  return request(`/api/notes/${encodeURIComponent(id)}`, z.object({ data: noteSchema }), {
    ...(signal ? { signal } : {}),
  });
}

export function createNote(input: NoteInput, signal?: AbortSignal) {
  return request("/api/notes", z.object({ data: noteSchema }), {
    method: "POST",
    body: JSON.stringify(input),
    ...(signal ? { signal } : {}),
  });
}

export function updateNote(note: Note, input: NoteInput, signal?: AbortSignal) {
  return request(`/api/notes/${encodeURIComponent(note.id)}`, z.object({ data: noteSchema }), {
    method: "PATCH",
    body: JSON.stringify({ ...input, updatedAt: note.updatedAt }),
    ...(signal ? { signal } : {}),
  });
}

export function deleteNote(id: string, signal?: AbortSignal) {
  return request(`/api/notes/${encodeURIComponent(id)}`, null, {
    method: "DELETE",
    ...(signal ? { signal } : {}),
  });
}

export function listJobs(scope: "today" | "upcoming" | "all" = "all", signal?: AbortSignal) {
  return request(`/api/jobs?scope=${scope}`, z.object({ data: z.array(jobSchema) }), {
    ...(signal ? { signal } : {}),
  });
}

export function getJob(id: string, signal?: AbortSignal) {
  return request(`/api/jobs/${encodeURIComponent(id)}`, z.object({ data: jobSchema }), {
    ...(signal ? { signal } : {}),
  });
}

export function getChecklist(jobId: string, signal?: AbortSignal) {
  return request(
    `/api/jobs/${encodeURIComponent(jobId)}/checklist`,
    z.object({ data: z.array(checklistStepSchema) }),
    { ...(signal ? { signal } : {}) },
  );
}

export type CompleteStepInput = {
  completed: boolean;
  value: string | null;
  assigneeId: string;
  queuedAt: string;
};
export function completeChecklistStep(
  stepId: string,
  input: CompleteStepInput,
  signal?: AbortSignal,
) {
  return request(
    `/api/checklists/${encodeURIComponent(stepId)}`,
    z.object({ data: checklistStepSchema }),
    { method: "PATCH", body: JSON.stringify(input), ...(signal ? { signal } : {}) },
  );
}

export type CaptureInput = {
  jobId: string;
  stepId: string;
  userId: string;
  note: string;
  photo: { uri: string; name: string; type: "image/jpeg" | "image/png" };
};
export function uploadCapture(input: CaptureInput, signal?: AbortSignal) {
  const body = new FormData();
  body.append("jobId", input.jobId);
  body.append("stepId", input.stepId);
  body.append("userId", input.userId);
  body.append("note", input.note);
  body.append("photo", input.photo as unknown as Blob);
  return request("/api/captures", z.object({ data: captureSchema }), {
    method: "POST",
    body,
    ...(signal ? { signal } : {}),
  });
}

function abortableDelay(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("The request was aborted.", "AbortError"));
      return;
    }
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    const onAbort = () => {
      clearTimeout(timeout);
      reject(signal?.reason ?? new DOMException("The request was aborted.", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
