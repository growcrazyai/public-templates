import { z } from "zod";

import { env } from "@/lib/env";
import type { components } from "./generated/schema";

export type Item = components["schemas"]["Item"];
export type Note = Item;
export type Notification = components["schemas"]["Notification"];
export type PageInfo = components["schemas"]["PageInfo"];
export type NoteInput = Pick<Note, "title" | "body" | "pinned"> &
  Partial<Pick<Note, "status" | "priority">>;

const noteSchema = z.object({
  id: z.string().length(24),
  title: z.string(),
  body: z.string(),
  pinned: z.boolean(),
  status: z.enum(["todo", "in-progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
const pageInfoSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  hasNext: z.boolean(),
});
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
    requestId: z.string(),
  }),
});
const notificationSchema = z.object({
  id: z.string().length(24),
  title: z.string(),
  body: z.string(),
  deepLink: z.string(),
  itemId: z.string().nullable(),
  targetValid: z.boolean(),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable(),
  readAt: z.string().datetime().nullable(),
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
          "Content-Type": "application/json",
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
    `/api/items?${query}`,
    z.object({ data: z.array(noteSchema), pageInfo: pageInfoSchema }),
    {
      ...(signal ? { signal } : {}),
    },
  );
}

export function getNote(id: string, signal?: AbortSignal) {
  return request(`/api/items/${encodeURIComponent(id)}`, z.object({ data: noteSchema }), {
    ...(signal ? { signal } : {}),
  });
}

export function createNote(input: NoteInput, signal?: AbortSignal) {
  return request("/api/items", z.object({ data: noteSchema }), {
    method: "POST",
    body: JSON.stringify(input),
    ...(signal ? { signal } : {}),
  });
}

export function updateNote(note: Note, input: NoteInput, signal?: AbortSignal) {
  return request(`/api/items/${encodeURIComponent(note.id)}`, z.object({ data: noteSchema }), {
    method: "PATCH",
    body: JSON.stringify({ ...input, updatedAt: note.updatedAt }),
    ...(signal ? { signal } : {}),
  });
}

export function deleteNote(id: string, signal?: AbortSignal) {
  return request(`/api/items/${encodeURIComponent(id)}`, null, {
    method: "DELETE",
    ...(signal ? { signal } : {}),
  });
}

export function listNotifications(cursor?: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ limit: "10" });
  if (cursor) query.set("cursor", cursor);
  return request(
    `/api/notifications?${query}`,
    z.object({
      data: z.array(notificationSchema),
      pageInfo: z.object({ nextCursor: z.string().nullable(), hasMore: z.boolean() }),
      meta: z.object({ unreadCount: z.number().int() }),
    }),
    { ...(signal ? { signal } : {}) },
  );
}

export function markNotificationRead(id: string, signal?: AbortSignal) {
  return request(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    z.object({ data: notificationSchema }),
    { method: "PATCH", body: "{}", ...(signal ? { signal } : {}) },
  );
}

export function markAllNotificationsRead(signal?: AbortSignal) {
  return request(
    "/api/notifications/read-all",
    z.object({ data: z.object({ markedRead: z.number().int() }) }),
    { method: "POST", body: "{}", ...(signal ? { signal } : {}) },
  );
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
