import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<
  paths["/api/notes"]["post"]["requestBody"]
>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<
  paths["/api/notes/{id}"]["patch"]["requestBody"]
>["content"]["application/json"];
export type Client = components["schemas"]["Client"];
export type Invoice = components["schemas"]["Invoice"];
export type InvoiceStatus = Invoice["status"];
export type Payment = components["schemas"]["Payment"];
export type CheckoutSession = components["schemas"]["CheckoutSession"];
export type CreateInvoiceInput = NonNullable<
  paths["/api/invoices"]["post"]["requestBody"]
>["content"]["application/json"];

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
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      (await response.json()) as ErrorEnvelope,
    );
  }
  return (await response.json()) as T;
}

export const api = {
  listNotes(
    query: { q: string; sort: string; page: number },
    signal?: AbortSignal,
  ) {
    const params = new URLSearchParams({
      q: query.q,
      sort: query.sort,
      page: String(query.page),
    });
    return requestJson<NotesPage>(
      `/api/notes?${params.toString()}`,
      signal ? { signal } : undefined,
    );
  },
  getNote(id: string, signal?: AbortSignal) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(
      `/api/notes/${id}`,
      signal ? { signal } : undefined,
    );
  },
  createNote(input: CreateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>("/api/notes", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  updateNote(id: string, input: UpdateNoteInput) {
    return requestJson<components["schemas"]["NoteEnvelope"]>(
      `/api/notes/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
    );
  },
  async deleteNote(id: string) {
    const response = await fetch(`/api/notes/${id}`, {
      method: "DELETE",
      headers: { accept: "application/json" },
    });
    if (!response.ok)
      throw new ApiClientError(
        response.status,
        (await response.json()) as ErrorEnvelope,
      );
  },
  getInvoice(id: string, signal?: AbortSignal) {
    return requestJson<components["schemas"]["InvoiceEnvelope"]>(
      `/api/invoices/${id}`,
      signal ? { signal } : undefined,
    );
  },
  createInvoice(input: CreateInvoiceInput) {
    return requestJson<components["schemas"]["InvoiceEnvelope"]>(
      "/api/invoices",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  issueInvoice(id: string) {
    return requestJson<components["schemas"]["InvoiceEnvelope"]>(
      `/api/invoices/${id}/issue`,
      { method: "POST", body: "{}" },
    );
  },
  voidInvoice(id: string) {
    return requestJson<components["schemas"]["InvoiceEnvelope"]>(
      `/api/invoices/${id}/void`,
      { method: "POST", body: "{}" },
    );
  },
  createCheckout(invoiceId: string) {
    return requestJson<components["schemas"]["CheckoutEnvelope"]>(
      "/api/payments/checkout",
      { method: "POST", body: JSON.stringify({ invoiceId }) },
    );
  },
  fakeCompleteCheckout(id: string) {
    return requestJson<components["schemas"]["PaymentDispositionEnvelope"]>(
      `/api/payments/fake-complete/${id}`,
      { method: "POST", body: "{}" },
    );
  },
};
