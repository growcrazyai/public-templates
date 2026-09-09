import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<
  paths["/api/notes"]["post"]["requestBody"]
>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<
  paths["/api/notes/{id}"]["patch"]["requestBody"]
>["content"]["application/json"];
export type ApiKey = components["schemas"]["ApiKey"];
export type ApiKeysPage = components["schemas"]["ApiKeyCollectionEnvelope"];
export type RevealedApiKey = components["schemas"]["RevealedApiKey"];
export type UsageRecord = components["schemas"]["UsageRecord"];
export type UsagePage = components["schemas"]["UsageCollectionEnvelope"];
export type CreateApiKeyInput = NonNullable<
  paths["/api/keys"]["post"]["requestBody"]
>["content"]["application/json"];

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
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      (await response.json()) as ErrorEnvelope,
    );
  }
  return (await response.json()) as T;
}

export const api = {
  listNotes(
    query: { q: string; sort: string; page: number },
    signal?: AbortSignal,
  ) {
    const params = new URLSearchParams({
      q: query.q,
      sort: query.sort,
      page: String(query.page),
    });
    return requestJson<NotesPage>(
      `/api/notes?${params.toString()}`,
      signal ? { signal } : undefined,
    );
  },
  getNote(id: string, signal?: AbortSignal) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(
      `/api/notes/${id}`,
      signal ? { signal } : undefined,
    );
  },
  createNote(input: CreateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>("/api/notes", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateNote(id: string, input: UpdateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(
      `/api/notes/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
    );
  },
  async deleteNote(id: string) {
    const response = await fetch(`/api/notes/${id}`, {
      method: "DELETE",
      headers: { accept: "application/json" },
    });
    if (!response.ok)
      throw new ApiClientError(
        response.status,
        (await response.json()) as ErrorEnvelope,
      );
  },
  listKeys(signal?: AbortSignal) {
    return requestJson<ApiKeysPage>(
      "/api/keys",
      signal ? { signal } : undefined,
    );
  },
  createKey(input: CreateApiKeyInput) {
    return requestJson<components["schemas"]["RevealedApiKeyEnvelope"]>(
      "/api/keys",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  rotateKey(id: string) {
    return requestJson<components["schemas"]["RevealedApiKeyEnvelope"]>(
      `/api/keys/${id}/rotate`,
      { method: "POST", body: "{}" },
    );
  },
  revokeKey(id: string) {
    return requestJson<components["schemas"]["ApiKeyEnvelope"]>(
      `/api/keys/${id}/revoke`,
      { method: "POST", body: "{}" },
    );
  },
  listUsage(keyId?: string, signal?: AbortSignal) {
    const query = keyId ? `?${new URLSearchParams({ keyId })}` : "";
    return requestJson<UsagePage>(
      `/api/usage${query}`,
      signal ? { signal } : undefined,
    );
  },
};
