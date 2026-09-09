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
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(`/api/notes?${params.toString()}`);
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`);
  },
  listServices() {
    return serverRequest<components["schemas"]["ServiceCollectionEnvelope"]>("/api/services");
  },
  getService(slug: string) {
    return serverRequest<components["schemas"]["ServiceEnvelope"]>(`/api/services/${slug}`);
  },
  listBookings(query: { q?: string; status?: string; date?: string; sort?: string; page?: number } = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== "") params.set(key, String(value));
    return serverRequest<components["schemas"]["BookingCollectionEnvelope"]>(`/api/bookings?${params.toString()}`);
  },
  getBooking(id: string) {
    return serverRequest<components["schemas"]["BookingEnvelope"]>(`/api/bookings/${id}`);
  },
  getAvailability() {
    return serverRequest<components["schemas"]["AvailabilityEnvelope"]>("/api/availability");
  },
};
