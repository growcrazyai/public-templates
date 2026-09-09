import type { components, paths } from "./generated/schema";

export type Note = components["schemas"]["Note"];
export type NotesPage = components["schemas"]["NoteCollectionEnvelope"];
export type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];
export type CreateNoteInput = NonNullable<paths["/api/notes"]["post"]["requestBody"]>["content"]["application/json"];
export type UpdateNoteInput = NonNullable<paths["/api/notes/{id}"]["patch"]["requestBody"]>["content"]["application/json"];
export type Conversation = components["schemas"]["Conversation"];
export type PromptTemplate = components["schemas"]["PromptTemplateCollectionEnvelope"]["data"][number];
export type ChatStreamEvent =
  | { event: "status"; data: { status: "submitted" | "streaming" } }
  | { event: "delta"; data: { content: string } }
  | { event: "complete"; data: { status: "complete"; conversation: Conversation } }
  | { event: "stopped"; data: { status: "stopped"; conversation: Conversation } }
  | { event: "error"; data: { status: "rate_limited" | "error"; code: string; message: string } };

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

async function streamChat(
  url: string,
  body: Record<string, unknown>,
  onEvent: (event: ChatStreamEvent) => void,
): Promise<void> {
  const response = await fetch(url, {
    method: "POST",
    headers: { accept: "text/event-stream", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new ApiClientError(response.status, (await response.json()) as ErrorEnvelope);
  if (!response.body) throw new Error("The response stream was not available.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    let boundary = buffer.indexOf("\n\n");
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const [eventLine, dataLine] = block.split("\n");
      if (eventLine?.startsWith("event: ") && dataLine?.startsWith("data: ")) {
        onEvent({ event: eventLine.slice(7), data: JSON.parse(dataLine.slice(6)) } as ChatStreamEvent);
      }
      boundary = buffer.indexOf("\n\n");
    }
    if (done) break;
  }
}

export const api = {
  listConversations() {
    return requestJson<components["schemas"]["ConversationCollectionEnvelope"]>("/api/chat/conversations");
  },
  getConversation(id: string) {
    return requestJson<components["schemas"]["ConversationEnvelope"]>(`/api/chat/conversations/${id}`);
  },
  listPrompts() {
    return requestJson<components["schemas"]["PromptTemplateCollectionEnvelope"]>("/api/chat/prompts");
  },
  createConversation() {
    return requestJson<components["schemas"]["ConversationEnvelope"]>("/api/chat/conversations", { method: "POST", body: "{}" });
  },
  sendMessage(id: string, input: { content: string; promptTemplateId: PromptTemplate["id"] }, onEvent: (event: ChatStreamEvent) => void) {
    return streamChat(`/api/chat/conversations/${id}/messages`, input, onEvent);
  },
  regenerate(id: string, promptTemplateId: PromptTemplate["id"], onEvent: (event: ChatStreamEvent) => void) {
    return streamChat(`/api/chat/conversations/${id}/regenerate`, { promptTemplateId }, onEvent);
  },
  stopConversation(id: string) {
    return requestJson<components["schemas"]["ConversationEnvelope"]>(`/api/chat/conversations/${id}/stop`, { method: "POST", body: "{}" });
  },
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
};
