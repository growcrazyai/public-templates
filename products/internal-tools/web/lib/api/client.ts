import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type InternalRequest = components["schemas"]["InternalRequest"];
export type RequestsPage = components["schemas"]["RequestCollectionEnvelope"];
export type CreateRequestInput = NonNullable<paths["/api/requests"]["post"]["requestBody"]>["content"]["application/json"];
export type TransitionRequestInput = NonNullable<paths["/api/requests/{id}/transition"]["post"]["requestBody"]>["content"]["application/json"];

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
  listRequests(query: { q: string; status?: string; type?: string; approverId?: string; sort: string; page: number }, signal?: AbortSignal) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    if (query.status) params.set("status", query.status);
    if (query.type) params.set("type", query.type);
    if (query.approverId) params.set("approverId", query.approverId);
    return requestJson<RequestsPage>(`/api/requests?${params.toString()}`, signal ? { signal } : undefined);
  },
  getRequest(id: string, signal?: AbortSignal) {
    return requestJson<components["schemas"]["RequestEnvelope"]>(`/api/requests/${id}`, signal ? { signal } : undefined);
  },
  createRequest(input: CreateRequestInput) {
    return requestJson<components["schemas"]["RequestEnvelope"]>("/api/requests", { method: "POST", body: JSON.stringify(input) });
  },
  transitionRequest(id: string, input: TransitionRequestInput) {
    return requestJson<components["schemas"]["RequestEnvelope"]>(`/api/requests/${id}/transition`, { method: "POST", body: JSON.stringify(input) });
  },
};
