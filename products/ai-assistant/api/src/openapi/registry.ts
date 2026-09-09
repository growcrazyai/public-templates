import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  conversationParamsSchema,
  conversationSchema,
  createConversationSchema,
  regenerateSchema,
  sendMessageSchema,
} from "../chat/schema.js";
import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const Conversation = registry.register("Conversation", conversationSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const ConversationEnvelope = registry.register("ConversationEnvelope", z.object({ data: Conversation }).strict());
const ConversationCollectionEnvelope = registry.register(
  "ConversationCollectionEnvelope",
  z.object({ data: z.array(Conversation) }).strict(),
);
const PromptTemplateCollectionEnvelope = registry.register(
  "PromptTemplateCollectionEnvelope",
  z.object({
    data: z.array(z.object({ id: z.enum(["answer", "draft", "plan"]), label: z.string(), instruction: z.string() }).strict()),
  }).strict(),
);
const ErrorEnvelope = registry.register(
  "ErrorEnvelope",
  z
    .object({
      error: z
        .object({
          code: z.string(),
          message: z.string(),
          fields: z.record(z.string(), z.array(z.string())).optional(),
          requestId: z.string(),
        })
        .strict(),
    })
    .strict(),
);

const response = (schema: z.ZodType, description: string, example: unknown) => ({
  description,
  content: { "application/json": { schema, example } },
});
const validationExample = {
  error: {
    code: "VALIDATION_ERROR",
    message: "Check the highlighted fields.",
    fields: { title: ["Enter a title"] },
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const notFoundExample = {
  error: { code: "NOTE_NOT_FOUND", message: "Note not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const conversationNotFoundExample = {
  error: { code: "CONVERSATION_NOT_FOUND", message: "Conversation not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const nothingToRegenerateExample = {
  error: { code: "NOTHING_TO_REGENERATE", message: "Send a message before regenerating an answer.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const notStreamingExample = {
  error: { code: "NOT_STREAMING", message: "This conversation is not currently streaming.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message: "This note changed after you opened it. Review the latest version and try again.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const internalExample = {
  error: {
    code: "INTERNAL_ERROR",
    message: "The request could not be completed.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const noteExample = {
  id: "65a000000000000000000001",
  title: "Release checklist",
  body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
  pinned: true,
  createdAt: "2026-08-31T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};
const conversationExample = {
  id: "66a000000000000000000001",
  title: "Launch brief review",
  status: "complete",
  messages: [
    { id: "65b000000000000000000011", role: "user", content: "Review the launch brief.", createdAt: "2026-09-03T08:55:00.000Z" },
    { id: "65b000000000000000000012", role: "assistant", content: "The brief has a clear audience and next step.", createdAt: "2026-09-03T08:55:02.000Z" },
  ],
  usage: { inputTokens: 18, outputTokens: 42, totalTokens: 60 },
  createdAt: "2026-09-03T08:55:00.000Z",
  updatedAt: "2026-09-03T08:55:02.000Z",
};

registry.registerPath({
  method: "get",
  path: "/api/notes",
  summary: "List notes",
  request: { query: listNotesQuerySchema },
  responses: {
    200: response(NoteCollectionEnvelope, "A page of notes.", {
      data: [noteExample],
      pageInfo: { page: 1, pageSize: 10, total: 18, hasNext: true },
    }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/chat/prompts",
  summary: "List prompt templates",
  responses: {
    200: response(PromptTemplateCollectionEnvelope, "The deterministic prompt-template registry.", {
      data: [{ id: "answer", label: "Answer clearly", instruction: "Answer directly, then explain the useful detail." }],
    }),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/chat/conversations",
  summary: "List conversations",
  responses: {
    200: response(ConversationCollectionEnvelope, "Persisted conversations ordered by recent activity.", { data: [conversationExample] }),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/chat/conversations",
  summary: "Create a conversation",
  request: { body: { content: { "application/json": { schema: createConversationSchema } } } },
  responses: {
    201: response(ConversationEnvelope, "A new empty conversation.", { data: { ...conversationExample, title: "New conversation", status: "empty", messages: [], usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } } }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/chat/conversations/{id}",
  summary: "Get a conversation",
  request: { params: conversationParamsSchema },
  responses: {
    200: response(ConversationEnvelope, "The requested conversation.", { data: conversationExample }),
    400: response(ErrorEnvelope, "The identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The conversation does not exist.", conversationNotFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

const streamResponse = {
  description: "A sequence of status, delta, completion, stopped, or recoverable error events.",
  content: {
    "text/event-stream": {
      schema: z.string(),
      example: "event: delta\\ndata: {\"content\":\"A streamed answer\"}\\n\\nevent: complete\\ndata: {\"status\":\"complete\"}\\n\\n",
    },
  },
};

registry.registerPath({
  method: "post",
  path: "/api/chat/conversations/{id}/messages",
  summary: "Send a message and stream the answer",
  request: { params: conversationParamsSchema, body: { content: { "application/json": { schema: sendMessageSchema } } } },
  responses: { 200: streamResponse, 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The conversation does not exist.", conversationNotFoundExample) },
});

registry.registerPath({
  method: "post",
  path: "/api/chat/conversations/{id}/regenerate",
  summary: "Regenerate the last answer",
  request: { params: conversationParamsSchema, body: { content: { "application/json": { schema: regenerateSchema } } } },
  responses: { 200: streamResponse, 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The conversation does not exist.", conversationNotFoundExample), 409: response(ErrorEnvelope, "There is no user message to regenerate.", nothingToRegenerateExample) },
});

registry.registerPath({
  method: "post",
  path: "/api/chat/conversations/{id}/stop",
  summary: "Stop an active answer",
  request: { params: conversationParamsSchema },
  responses: { 200: response(ConversationEnvelope, "The stopped conversation.", { data: { ...conversationExample, status: "stopped" } }), 404: response(ErrorEnvelope, "The conversation does not exist.", conversationNotFoundExample), 409: response(ErrorEnvelope, "The conversation is not streaming.", notStreamingExample) },
});

registry.registerPath({
  method: "post",
  path: "/api/notes",
  summary: "Create a note",
  request: {
    body: { content: { "application/json": { schema: createNoteSchema } } },
  },
  responses: {
    201: response(NoteEnvelope, "The created note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/notes/{id}",
  summary: "Update a note",
  request: {
    params: noteParamsSchema,
    body: { content: { "application/json": { schema: updateNoteSchema } } },
  },
  responses: {
    200: response(NoteEnvelope, "The updated note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    409: response(ErrorEnvelope, "The update token is stale.", conflictExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "AI assistant exemplar API",
    version: "1.0.0",
    description: "Versionless notes CRUD plus persisted, deterministic streaming chat.",
  },
});
