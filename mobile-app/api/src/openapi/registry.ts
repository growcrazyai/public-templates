import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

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
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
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

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Notes exemplar API",
    version: "1.0.0",
    description: "Versionless notes CRUD and operational health interface.",
  },
});
