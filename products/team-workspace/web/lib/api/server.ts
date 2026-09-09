import "server-only";

import type { components } from "./generated/schema";
import { getWebEnv } from "@/lib/env";

export class ServerApiError extends Error {
  constructor(readonly status: number) {
    super(`API request failed with status ${status}`);
    this.name = "ServerApiError";
  }
}

async function serverRequest<T>(path: string, userId?: string): Promise<T> {
  const session = userId === "67a000000000000000000002" ? "threadspace-lin-demo" : "threadspace-ada-demo";
  const response = await fetch(new URL(path, getWebEnv().API_URL), {
    headers: { accept: "application/json", ...(userId ? { authorization: `Bearer ${session}` } : {}) },
    cache: "no-store",
  });
  if (!response.ok) throw new ServerApiError(response.status);
  return (await response.json()) as T;
}

export const serverApi = {
  listProjects(userId: string) {
    return serverRequest<components["schemas"]["ProjectCollectionEnvelope"]>("/api/live/projects", userId);
  },
  listSharedNotes(projectId: string, userId: string) {
    return serverRequest<components["schemas"]["SharedNoteCollectionEnvelope"]>(`/api/live/projects/${projectId}/notes`, userId);
  },
  getSharedNote(noteId: string, userId: string) {
    return serverRequest<components["schemas"]["SharedNoteAccessEnvelope"]>(`/api/live/notes/${noteId}`, userId);
  },
  listNotes(query: { q: string; sort: string; page: number }) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(`/api/notes?${params.toString()}`);
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`);
  },
};
