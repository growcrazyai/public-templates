import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import { channelTokenSchema, liveIdParamsSchema, liveNoteParamsSchema, projectSchema, revokeParamsSchema, sharedNoteSchema } from "../live/schema.js";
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
const Project = registry.register("Project", projectSchema);
const SharedNote = registry.register("SharedNote", sharedNoteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const ProjectCollectionEnvelope = registry.register("ProjectCollectionEnvelope", z.object({ data: z.array(Project) }).strict());
const SharedNoteCollectionEnvelope = registry.register("SharedNoteCollectionEnvelope", z.object({ data: z.array(SharedNote) }).strict());
const SharedNoteAccessEnvelope = registry.register("SharedNoteAccessEnvelope", z.object({ data: z.object({ note: SharedNote, permission: z.enum(["viewer", "editor"]) }).strict() }).strict());
const ChannelTokenEnvelope = registry.register("ChannelTokenEnvelope", z.object({ data: z.object({ token: z.string().length(24), permission: z.enum(["viewer", "editor"]), expiresInSeconds: z.number().int() }).strict() }).strict());
const RevokedMembershipEnvelope = registry.register("RevokedMembershipEnvelope", z.object({ data: z.object({ userId: z.string().length(24), status: z.literal("revoked") }).strict() }).strict());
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
const demoUserHeaders = z.object({ authorization: z.string().regex(/^Bearer threadspace-(ada|lin)-demo$/) }).strict();
const projectExample = {
  id: "67b000000000000000000001",
  name: "Autumn launch",
  description: "Decisions, drafts, and launch-day coordination.",
  memberships: [
    { userId: "67a000000000000000000001", permission: "editor", status: "active" },
    { userId: "67a000000000000000000002", permission: "editor", status: "active" },
  ],
  createdAt: "2026-08-18T09:00:00.000Z",
};
const sharedNoteExample = {
  id: "67c000000000000000000001",
  projectId: projectExample.id,
  title: "Launch room brief",
  content: "The launch room keeps one decision record and a named owner for each risk.",
  revision: 1,
  updatedBy: "67a000000000000000000001",
  updatedAt: "2026-09-03T09:15:00.000Z",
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
  path: "/api/live/projects",
  summary: "List authorized projects",
  request: { headers: demoUserHeaders },
  responses: {
    200: response(ProjectCollectionEnvelope, "Projects visible to the demo user.", { data: [projectExample] }),
    401: response(ErrorEnvelope, "An authenticated demo session is required.", { error: { code: "DEMO_SESSION_REQUIRED", message: "Choose a valid demo session.", requestId: "req-live" } }),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/live/projects/{projectId}/notes",
  summary: "List project shared notes",
  request: { params: liveIdParamsSchema, headers: demoUserHeaders },
  responses: {
    200: response(SharedNoteCollectionEnvelope, "Shared notes in the authorized project.", { data: [sharedNoteExample] }),
    403: response(ErrorEnvelope, "Project access is denied or revoked.", { error: { code: "ROOM_ACCESS_DENIED", message: "You do not have access to this project.", requestId: "req-live" } }),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/live/notes/{noteId}",
  summary: "Get an authorized shared note",
  request: { params: liveNoteParamsSchema, headers: demoUserHeaders },
  responses: {
    200: response(SharedNoteAccessEnvelope, "The note and current member permission.", { data: { note: sharedNoteExample, permission: "editor" } }),
    404: response(ErrorEnvelope, "The shared note does not exist.", { error: { code: "SHARED_NOTE_NOT_FOUND", message: "Shared note not found.", requestId: "req-live" } }),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/live/channel-token",
  summary: "Issue an authorized WebSocket channel token",
  request: { headers: demoUserHeaders, body: { content: { "application/json": { schema: channelTokenSchema } } } },
  responses: {
    201: response(ChannelTokenEnvelope, "A single-use five-minute room token.", { data: { token: "67d000000000000000000001", permission: "editor", expiresInSeconds: 300 } }),
    403: response(ErrorEnvelope, "Project access is denied or revoked.", { error: { code: "ROOM_ACCESS_REVOKED", message: "Your access to this project was revoked.", requestId: "req-live" } }),
    404: response(ErrorEnvelope, "The shared note does not exist.", { error: { code: "SHARED_NOTE_NOT_FOUND", message: "Shared note not found.", requestId: "req-live" } }),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/live/projects/{projectId}/members/{userId}/revoke",
  summary: "Revoke a project membership",
  request: { params: revokeParamsSchema, headers: demoUserHeaders },
  responses: {
    200: response(RevokedMembershipEnvelope, "The revoked membership.", { data: { userId: "67a000000000000000000002", status: "revoked" } }),
    403: response(ErrorEnvelope, "The requester cannot manage membership.", { error: { code: "MEMBER_ADMIN_DENIED", message: "Only editors can revoke room access.", requestId: "req-live" } }),
    404: response(ErrorEnvelope, "The membership does not exist.", { error: { code: "MEMBERSHIP_NOT_FOUND", message: "Project membership not found.", requestId: "req-live" } }),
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
    title: "Team workspace exemplar API",
    version: "1.0.0",
    description: "Versionless notes CRUD plus authorized project rooms and self-hosted WebSocket tokens.",
  },
});
