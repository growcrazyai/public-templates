import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type Booking = components["schemas"]["Booking"];
export type BookingService = components["schemas"]["BookingService"];
export type Slot = components["schemas"]["Slot"];
export type Availability = components["schemas"]["AvailabilityEnvelope"]["data"];
export type BookingsPage = components["schemas"]["BookingCollectionEnvelope"];
export type CreateBookingInput = NonNullable<paths["/api/bookings"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateBookingStatusInput = NonNullable<paths["/api/bookings/{id}/status"]["patch"]["requestBody"]>["content"]["application/json"];
export type ReplaceAvailabilityInput = NonNullable<paths["/api/availability"]["put"]["requestBody"]>["content"]["application/json"];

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
  listServices(signal?: AbortSignal) {
    return requestJson<components["schemas"]["ServiceCollectionEnvelope"]>("/api/services", signal ? { signal } : undefined);
  },
  getSlots(service: string, date: string, signal?: AbortSignal) {
    const params = new URLSearchParams({ service, date });
    return requestJson<components["schemas"]["SlotCollectionEnvelope"]>(`/api/availability/slots?${params.toString()}`, signal ? { signal } : undefined);
  },
  createBooking(input: CreateBookingInput) {
    return requestJson<components["schemas"]["BookingEnvelope"]>("/api/bookings", { method: "POST", body: JSON.stringify(input) });
  },
  updateBookingStatus(id: string, input: UpdateBookingStatusInput) {
    return requestJson<components["schemas"]["BookingEnvelope"]>(`/api/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify(input) });
  },
  replaceAvailability(input: ReplaceAvailabilityInput) {
    return requestJson<components["schemas"]["AvailabilityEnvelope"]>("/api/availability", { method: "PUT", body: JSON.stringify(input) });
  },
};
