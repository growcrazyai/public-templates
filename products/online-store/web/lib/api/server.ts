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
  listProducts(query: { q?: string; category?: string; sort?: string; page?: number } = {}) { const params=new URLSearchParams();for(const[key,value]of Object.entries(query))if(value!==undefined&&value!=="")params.set(key,String(value));return serverRequest<components["schemas"]["ProductCollectionEnvelope"]>(`/api/products?${params.toString()}`); },
  getProduct(slug: string) { return serverRequest<components["schemas"]["ProductEnvelope"]>(`/api/products/${slug}`); },
  getProductById(id: string) { return serverRequest<components["schemas"]["ProductEnvelope"]>(`/api/products/id/${id}`); },
  getCart(id = "cart_demo") { return serverRequest<components["schemas"]["CartEnvelope"]>(`/api/cart/${id}`); },
  listOrders(query: { q?: string; status?: string; sort?: string; page?: number } = {}) { const params=new URLSearchParams();for(const[key,value]of Object.entries(query))if(value!==undefined&&value!=="")params.set(key,String(value));return serverRequest<components["schemas"]["OrderCollectionEnvelope"]>(`/api/orders?${params.toString()}`); },
  getOrder(id: string) { return serverRequest<components["schemas"]["OrderEnvelope"]>(`/api/orders/${id}`); },
};
