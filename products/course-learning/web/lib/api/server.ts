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
  listCourses() { return serverRequest<components["schemas"]["CourseCollectionEnvelope"]>("/api/courses"); },
  getCourse(slug: string) { return serverRequest<components["schemas"]["CourseEnvelope"]>(`/api/courses/${slug}`); },
  listLearners() { return serverRequest<components["schemas"]["LearnerCollectionEnvelope"]>("/api/learners"); },
  listEnrollments(learnerId: string) { return serverRequest<components["schemas"]["EnrollmentCollectionEnvelope"]>(`/api/enrollments?learnerId=${learnerId}`); },
  listProgress(query: { learnerId?: string; courseId?: string } = {}) { const params = new URLSearchParams(); if (query.learnerId) params.set("learnerId", query.learnerId); if (query.courseId) params.set("courseId", query.courseId); return serverRequest<components["schemas"]["CourseProgressCollectionEnvelope"]>(`/api/progress?${params.toString()}`); },
  listNotes(query: { q: string; sort: string; page: number }) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(`/api/notes?${params.toString()}`);
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`);
  },
};
