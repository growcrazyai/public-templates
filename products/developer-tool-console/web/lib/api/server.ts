import "server-only";

import type { components } from "./generated/schema";
import { getWebEnv } from "@/lib/env";

export class ServerApiError extends Error {
  constructor(readonly status: number) {
    super(`API request failed with status ${status}`);
    this.name = "ServerApiError";
  }
}

async function serverRequest<T>(path: string): Promise<T> {
  const response = await fetch(new URL(path, getWebEnv().API_URL), {
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new ServerApiError(response.status);
  return (await response.json()) as T;
}

export const serverApi = {
  listNotes(query: { q: string; sort: string; page: number }) {
    const params = new URLSearchParams({
      q: query.q,
      sort: query.sort,
      page: String(query.page),
    });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(
      `/api/notes?${params.toString()}`,
    );
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(
      `/api/notes/${id}`,
    );
  },
  listKeys() {
    return serverRequest<components["schemas"]["ApiKeyCollectionEnvelope"]>(
      "/api/keys",
    );
  },
  listUsage(keyId?: string) {
    const query = keyId ? `?${new URLSearchParams({ keyId })}` : "";
    return serverRequest<components["schemas"]["UsageCollectionEnvelope"]>(
      `/api/usage${query}`,
    );
  },
};
