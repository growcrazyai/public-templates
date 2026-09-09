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
export type User = components["schemas"]["User"];
export type PublicSession = components["schemas"]["PublicSession"];
export type OrganizationMembership =
  components["schemas"]["OrganizationMembership"];
export type Invitation = components["schemas"]["Invitation"];
export type Plan = components["schemas"]["Plan"];
export type Subscription = components["schemas"]["Subscription"];
export type Invoice = components["schemas"]["Invoice"];
export type SignInInput = NonNullable<
  paths["/api/auth/session"]["post"]["requestBody"]
>["content"]["application/json"];
export type RegistrationInput = NonNullable<
  paths["/api/auth/registration"]["post"]["requestBody"]
>["content"]["application/json"];
export type CheckoutInput = NonNullable<
  paths["/api/billing/checkout"]["post"]["requestBody"]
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
  signIn(input: SignInInput) {
    return requestJson<components["schemas"]["AuthSessionEnvelope"]>(
      "/api/auth/session",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  getSession(signal?: AbortSignal) {
    return requestJson<components["schemas"]["AuthSessionEnvelope"]>(
      "/api/auth/session",
      signal ? { signal } : undefined,
    );
  },
  async signOut() {
    const response = await fetch("/api/auth/session", {
      method: "DELETE",
      headers: { accept: "application/json" },
    });
    if (!response.ok)
      throw new ApiClientError(
        response.status,
        (await response.json()) as ErrorEnvelope,
      );
  },
  register(input: RegistrationInput) {
    return requestJson<components["schemas"]["UserEnvelope"]>(
      "/api/auth/registration",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  forgotPassword(email: string) {
    return requestJson<components["schemas"]["AcceptedEnvelope"]>(
      "/api/auth/password/forgot",
      { method: "POST", body: JSON.stringify({ email }) },
    );
  },
  resetPassword(token: string, password: string) {
    return requestJson<components["schemas"]["BooleanResultEnvelope"]>(
      "/api/auth/password/reset",
      { method: "POST", body: JSON.stringify({ token, password }) },
    );
  },
  verifyEmail(token: string) {
    return requestJson<components["schemas"]["UserEnvelope"]>(
      "/api/auth/verify-email",
      { method: "POST", body: JSON.stringify({ token }) },
    );
  },
  resendVerification(email: string) {
    return requestJson<components["schemas"]["AcceptedEnvelope"]>(
      "/api/auth/verification/resend",
      { method: "POST", body: JSON.stringify({ email }) },
    );
  },
  updateProfile(name: string) {
    return requestJson<components["schemas"]["UserEnvelope"]>(
      "/api/auth/profile",
      { method: "PATCH", body: JSON.stringify({ name }) },
    );
  },
  changePassword(currentPassword: string, password: string) {
    return requestJson<components["schemas"]["BooleanResultEnvelope"]>(
      "/api/auth/password/change",
      { method: "POST", body: JSON.stringify({ currentPassword, password }) },
    );
  },
  listSessions() {
    return requestJson<components["schemas"]["SessionCollectionEnvelope"]>(
      "/api/auth/sessions",
    );
  },
  async revokeSession(id: string) {
    const response = await fetch(`/api/auth/sessions/${id}`, {
      method: "DELETE",
      headers: { accept: "application/json" },
    });
    if (!response.ok)
      throw new ApiClientError(
        response.status,
        (await response.json()) as ErrorEnvelope,
      );
  },
  listOrganizations() {
    return requestJson<components["schemas"]["OrganizationCollectionEnvelope"]>(
      "/api/orgs",
    );
  },
  createOrganization(name: string) {
    return requestJson<components["schemas"]["OrganizationMembershipEnvelope"]>(
      "/api/orgs",
      { method: "POST", body: JSON.stringify({ name }) },
    );
  },
  switchOrganization(id: string) {
    return requestJson<components["schemas"]["ActiveOrganizationEnvelope"]>(
      `/api/orgs/${id}/switch`,
      { method: "POST", body: "{}" },
    );
  },
  inviteMember(id: string, email: string, role: "admin" | "member" | "viewer") {
    return requestJson<components["schemas"]["InvitationEnvelope"]>(
      `/api/orgs/${id}/invitations`,
      { method: "POST", body: JSON.stringify({ email, role }) },
    );
  },
  listPlans() {
    return requestJson<components["schemas"]["PlanCollectionEnvelope"]>(
      "/api/billing/plans",
    );
  },
  getSubscription() {
    return requestJson<components["schemas"]["SubscriptionEnvelope"]>(
      "/api/billing/subscription",
    );
  },
  listInvoices() {
    return requestJson<components["schemas"]["InvoiceCollectionEnvelope"]>(
      "/api/billing/invoices",
    );
  },
  getEntitlement(key: string) {
    return requestJson<components["schemas"]["EntitlementEnvelope"]>(
      `/api/billing/entitlements/${encodeURIComponent(key)}`,
    );
  },
  checkout(input: CheckoutInput) {
    return requestJson<components["schemas"]["CheckoutEnvelope"]>(
      "/api/billing/checkout",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  portal() {
    return requestJson<components["schemas"]["PortalEnvelope"]>(
      "/api/billing/portal",
      { method: "POST", body: "{}" },
    );
  },
};
