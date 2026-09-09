import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type Activity = components["schemas"]["Activity"];
export type Company = components["schemas"]["Company"];
export type Contact = components["schemas"]["Contact"];
export type Deal = components["schemas"]["Deal"];
export type ChangeDealStageInput = NonNullable<paths["/api/deals/{id}/stage"]["patch"]["requestBody"]>["content"]["application/json"];
export type CreateActivityInput = NonNullable<paths["/api/activities"]["post"]["requestBody"]>["content"]["application/json"];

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
  listDeals(query: { q: string; stage?: string; companyId?: string; sort: string; page: number }, signal?: AbortSignal) {
    const params = paramsFor(query); return requestJson<components["schemas"]["DealCollectionEnvelope"]>(`/api/deals?${params}`, signal ? { signal } : undefined);
  },
  changeDealStage(id: string, input: ChangeDealStageInput) {
    return requestJson<components["schemas"]["DealEnvelope"]>(`/api/deals/${id}/stage`, { method: "PATCH", body: JSON.stringify(input) });
  },
  createActivity(input: CreateActivityInput) {
    return requestJson<components["schemas"]["ActivityEnvelope"]>("/api/activities", { method: "POST", body: JSON.stringify(input) });
  },
};

function paramsFor(query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== "") params.set(key, String(value));
  return params.toString();
}
