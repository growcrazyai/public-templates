import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type Project = components["schemas"]["Project"];
export type Person = components["schemas"]["Person"];
export type Task = components["schemas"]["Task"];
export type Comment = components["schemas"]["Comment"];
export type TasksPage = components["schemas"]["TaskCollectionEnvelope"];
export type CommentsPage = components["schemas"]["CommentCollectionEnvelope"];
export type CreateTaskInput = NonNullable<paths["/api/tasks"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateTaskStatusInput = NonNullable<paths["/api/tasks/{id}/status"]["patch"]["requestBody"]>["content"]["application/json"];
export type CreateCommentInput = NonNullable<paths["/api/comments"]["post"]["requestBody"]>["content"]["application/json"];

export class ApiClientError extends Error {
  readonly code: string;
  readonly fields: Record<string, string[]> | undefined;
  readonly requestId: string;
  readonly status: number;

  constructor(status: number, envelope: ErrorEnvelope) {
    super(envelope.error.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = envelope.error.code;
    this.fields = envelope.error.fields;
    this.requestId = envelope.error.requestId;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  if (!response.ok) {
    throw new ApiClientError(response.status, (await response.json()) as ErrorEnvelope);
  }
  return (await response.json()) as T;
}

export const api = {
  createTask(input: CreateTaskInput) { return requestJson<components["schemas"]["TaskEnvelope"]>("/api/tasks", { method: "POST", body: JSON.stringify(input) }); },
  updateTaskStatus(id: string, input: UpdateTaskStatusInput) { return requestJson<components["schemas"]["TaskEnvelope"]>(`/api/tasks/${id}/status`, { method: "PATCH", body: JSON.stringify(input) }); },
  createComment(input: CreateCommentInput) { return requestJson<components["schemas"]["CommentEnvelope"]>("/api/comments", { method: "POST", body: JSON.stringify(input) }); },
  listNotes(query: { q: string; sort: string; page: number }, signal?: AbortSignal) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return requestJson<NotesPage>(`/api/notes?${params.toString()}`, signal ? { signal } : undefined);
  },
  getNote(id: string, signal?: AbortSignal) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`, signal ? { signal } : undefined);
  },
  createNote(input: CreateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>("/api/notes", { method: "POST", body: JSON.stringify(input) });
  },
  updateNote(id: string, input: UpdateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`, { method: "PATCH", body: JSON.stringify(input) });
  },
  async deleteNote(id: string) {
    const response = await fetch(`/api/notes/${id}`, { method: "DELETE", headers: { accept: "application/json" } });
    if (!response.ok) throw new ApiClientError(response.status, (await response.json()) as ErrorEnvelope);
  },
};
