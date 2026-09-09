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
  listProjects() { return serverRequest<components["schemas"]["ProjectCollectionEnvelope"]>("/api/projects"); },
  getProject(id: string) { return serverRequest<components["schemas"]["ProjectEnvelope"]>(`/api/projects/${id}`); },
  listPeople() { return serverRequest<components["schemas"]["PeopleEnvelope"]>("/api/people"); },
  listTasks(query: { projectId?: string; assigneeId?: string; status?: string; sort?: string; page?: number } = {}) { const params = new URLSearchParams(); for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value)); return serverRequest<components["schemas"]["TaskCollectionEnvelope"]>(`/api/tasks?${params.toString()}`); },
  getTask(id: string) { return serverRequest<components["schemas"]["TaskEnvelope"]>(`/api/tasks/${id}`); },
  listComments(query: { taskId?: string; page?: number } = {}) { const params = new URLSearchParams(); for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value)); return serverRequest<components["schemas"]["CommentCollectionEnvelope"]>(`/api/comments?${params.toString()}`); },
  listNotes(query: { q: string; sort: string; page: number }) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(`/api/notes?${params.toString()}`);
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`);
  },
};
