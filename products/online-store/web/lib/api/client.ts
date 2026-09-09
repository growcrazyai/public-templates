import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type Product = components["schemas"]["Product"]; export type Cart = components["schemas"]["Cart"]; export type Order = components["schemas"]["Order"]; export type ProductsPage = components["schemas"]["ProductCollectionEnvelope"]; export type OrdersPage = components["schemas"]["OrderCollectionEnvelope"];
export type AddCartInput = NonNullable<paths["/api/cart/{id}/items"]["post"]["requestBody"]>["content"]["application/json"]; export type CheckoutInput = NonNullable<paths["/api/orders/checkout"]["post"]["requestBody"]>["content"]["application/json"]; export type UpdateProductInput = NonNullable<paths["/api/products/{id}"]["patch"]["requestBody"]>["content"]["application/json"]; export type UpdateOrderInput = NonNullable<paths["/api/orders/{id}/status"]["patch"]["requestBody"]>["content"]["application/json"];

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
  addCartItem(id: string, input: AddCartInput) { return requestJson<components["schemas"]["CartEnvelope"]>(`/api/cart/${id}/items`, { method: "POST", body: JSON.stringify(input) }); },
  updateCartItem(id: string, variantId: string, quantity: number) { return requestJson<components["schemas"]["CartEnvelope"]>(`/api/cart/${id}/items/${variantId}`, { method: "PATCH", body: JSON.stringify({ quantity }) }); },
  removeCartItem(id: string, variantId: string) { return requestJson<components["schemas"]["CartEnvelope"]>(`/api/cart/${id}/items/${variantId}`, { method: "DELETE" }); },
  checkout(input: CheckoutInput) { return requestJson<components["schemas"]["CheckoutEnvelope"]>("/api/orders/checkout", { method: "POST", body: JSON.stringify(input) }); },
  completeFakeCheckout(id: string) { return requestJson<components["schemas"]["OrderEnvelope"]>(`/api/orders/fake-complete/${id}`, { method: "POST" }); },
  updateProduct(id: string, input: UpdateProductInput) { return requestJson<components["schemas"]["ProductEnvelope"]>(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify(input) }); },
  updateOrder(id: string, input: UpdateOrderInput) { return requestJson<components["schemas"]["OrderEnvelope"]>(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify(input) }); },
};
