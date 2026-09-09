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
  listCompanies(query: { q: string; industry?: string; sort: string; page: number }) {
    return serverRequest<components["schemas"]["CompanyCollectionEnvelope"]>(`/api/companies?${paramsFor(query)}`);
  },
  getCompany(id: string) { return serverRequest<components["schemas"]["CompanyEnvelope"]>(`/api/companies/${id}`); },
  listContacts(query: { q: string; companyId?: string; sort: string; page: number }) {
    return serverRequest<components["schemas"]["ContactCollectionEnvelope"]>(`/api/contacts?${paramsFor(query)}`);
  },
  getContact(id: string) { return serverRequest<components["schemas"]["ContactEnvelope"]>(`/api/contacts/${id}`); },
  listDeals(query: { q: string; stage?: string; companyId?: string; sort: string; page: number }) {
    return serverRequest<components["schemas"]["DealCollectionEnvelope"]>(`/api/deals?${paramsFor(query)}`);
  },
  getDeal(id: string) { return serverRequest<components["schemas"]["DealEnvelope"]>(`/api/deals/${id}`); },
  listActivities(query: { recordType?: string; recordId?: string; kind?: string; sort: string; page: number }) {
    return serverRequest<components["schemas"]["ActivityCollectionEnvelope"]>(`/api/activities?${paramsFor(query)}`);
  },
};

function paramsFor(query: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== "") params.set(key, String(value));
  return params.toString();
}
