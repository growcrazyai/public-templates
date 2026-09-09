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
  listSellers() { return serverRequest<components["schemas"]["SellerCollectionEnvelope"]>("/api/sellers"); },
  getSeller(id: string) { return serverRequest<components["schemas"]["SellerEnvelope"]>(`/api/sellers/${id}`); },
  listListings(query: { q?: string; category?: string; minPrice?: number; maxPrice?: number; status?: string; sellerId?: string; sort?: string; page?: number }) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
    return serverRequest<components["schemas"]["ListingCollectionEnvelope"]>(`/api/listings?${params.toString()}`);
  },
  getListing(id: string) { return serverRequest<components["schemas"]["ListingEnvelope"]>(`/api/listings/${id}`); },
  listEnquiries(query: { sellerId?: string; status?: string; page?: number } = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
    return serverRequest<components["schemas"]["EnquiryCollectionEnvelope"]>(`/api/enquiries?${params.toString()}`);
  },
  listNotes(query: { q: string; sort: string; page: number }) {
    const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(query.page) });
    return serverRequest<components["schemas"]["NoteCollectionEnvelope"]>(`/api/notes?${params.toString()}`);
  },
  getNote(id: string) {
    return serverRequest<components["schemas"]["NoteEnvelope"]>(`/api/notes/${id}`);
  },
};
