import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import {
  createRequestSchema,
  listRequestsQuerySchema,
  requestParamsSchema,
  requestSchema,
  transitionRequestSchema,
} from "../requests/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const InternalRequest = registry.register("InternalRequest", requestSchema);
const RequestEnvelope = registry.register("RequestEnvelope", z.object({ data: InternalRequest }).strict());
const RequestCollectionEnvelope = registry.register(
  "RequestCollectionEnvelope",
  z.object({ data: z.array(InternalRequest), pageInfo: PageInfo }).strict(),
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
const requestExample = {
  id: "67c000000000000000000005",
  title: "Support export permission",
  type: "access",
  description: "Temporary export permission for the support backlog reconciliation.",
  requesterName: "Nadia Cole",
  costCenter: "Support",
  approver: { id: "67b000000000000000000001", name: "Leah Chen", email: "leah@example.test" },
  status: "submitted",
  auditTrail: [
    { id: "67d000000000000000000011", action: "created", actorId: "requester-5", actorName: "Nadia Cole", fromStatus: null, toStatus: "draft", occurredAt: "2026-08-14T08:30:00.000Z" },
    { id: "67d000000000000000000012", action: "submitted", actorId: "requester", actorName: "Nadia Cole", fromStatus: "draft", toStatus: "submitted", occurredAt: "2026-08-14T09:30:00.000Z" },
  ],
  createdAt: "2026-08-14T08:30:00.000Z",
  updatedAt: "2026-08-14T09:30:00.000Z",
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

registry.registerPath({
  method: "get",
  path: "/api/requests",
  summary: "List and filter requests",
  request: { query: listRequestsQuerySchema },
  responses: {
    200: response(RequestCollectionEnvelope, "A page of requests.", { data: [requestExample], pageInfo: { page: 1, pageSize: 10, total: 20, hasNext: true } }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/requests",
  summary: "Create a draft request",
  request: { body: { content: { "application/json": { schema: createRequestSchema } } } },
  responses: {
    201: response(RequestEnvelope, "The created draft request.", { data: requestExample }),
    400: response(ErrorEnvelope, "The request input is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/requests/{id}",
  summary: "Get a request and audit trail",
  request: { params: requestParamsSchema },
  responses: {
    200: response(RequestEnvelope, "The requested workflow record.", { data: requestExample }),
    400: response(ErrorEnvelope, "The identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The request does not exist.", { error: { code: "REQUEST_NOT_FOUND", message: "Request not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/requests/{id}/transition",
  summary: "Apply a validated request transition",
  request: { params: requestParamsSchema, body: { content: { "application/json": { schema: transitionRequestSchema } } } },
  responses: {
    200: response(RequestEnvelope, "The transitioned request.", { data: requestExample }),
    400: response(ErrorEnvelope, "The transition input is invalid.", validationExample),
    403: response(ErrorEnvelope, "The actor cannot decide this request.", { error: { code: "APPROVER_MISMATCH", message: "Only the assigned approver can decide this request.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }),
    404: response(ErrorEnvelope, "The request does not exist.", { error: { code: "REQUEST_NOT_FOUND", message: "Request not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }),
    409: response(ErrorEnvelope, "The transition is illegal from the current state.", { error: { code: "REQUEST_TRANSITION_CONFLICT", message: "Approved requests can only be archived.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Internal tools API",
    version: "1.0.0",
    description: "Versionless notes CRUD, request approval, audit, and operational health interface.",
  },
});
