import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import {
  apiKeyIdParamsSchema,
  apiKeySchema,
  createApiKeySchema,
  guardedProfileSchema,
  revealedApiKeySchema,
} from "../keys/schema.js";
import { listUsageQuerySchema, usageRecordSchema } from "../usage/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z
    .object({
      page: z.number().int(),
      pageSize: z.number().int(),
      total: z.number().int(),
      hasNext: z.boolean(),
    })
    .strict(),
);
const NoteEnvelope = registry.register(
  "NoteEnvelope",
  z.object({ data: Note }).strict(),
);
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
const ApiKey = registry.register("ApiKey", apiKeySchema);
const RevealedApiKey = registry.register(
  "RevealedApiKey",
  revealedApiKeySchema,
);
const UsageRecord = registry.register("UsageRecord", usageRecordSchema);
const GuardedProfile = registry.register(
  "GuardedProfile",
  guardedProfileSchema,
);
const ApiKeyEnvelope = registry.register(
  "ApiKeyEnvelope",
  z.object({ data: ApiKey }).strict(),
);
const RevealedApiKeyEnvelope = registry.register(
  "RevealedApiKeyEnvelope",
  z.object({ data: RevealedApiKey }).strict(),
);
const ApiKeyCollectionEnvelope = registry.register(
  "ApiKeyCollectionEnvelope",
  z.object({ data: z.array(ApiKey), pageInfo: PageInfo }).strict(),
);
const UsageCollectionEnvelope = registry.register(
  "UsageCollectionEnvelope",
  z.object({ data: z.array(UsageRecord), pageInfo: PageInfo }).strict(),
);
const GuardedProfileEnvelope = registry.register(
  "GuardedProfileEnvelope",
  z.object({ data: GuardedProfile }).strict(),
);
registry.registerComponent("securitySchemes", "ApiKeyBearer", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "API key",
});

const response = (
  schema: z.ZodType,
  description: string,
  example: unknown,
) => ({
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
  error: {
    code: "NOTE_NOT_FOUND",
    message: "Note not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message:
      "This note changed after you opened it. Review the latest version and try again.",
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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

const apiKeyExample = {
  id: "78a000000000000000000001",
  name: "Production read path",
  prefix: "sk_live_prod",
  scopes: ["profile:read", "projects:read", "usage:read"],
  status: "active",
  createdAt: "2026-07-18T10:00:00.000Z",
  lastUsedAt: "2026-09-03T08:42:00.000Z",
  rotatedAt: null,
  revokedAt: null,
};
const revealedExample = {
  key: apiKeyExample,
  secret: "sk_live_example_returned_once",
};
const keyNotFoundExample = {
  error: {
    code: "API_KEY_NOT_FOUND",
    message: "API key not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const rotatedConflictExample = {
  error: {
    code: "KEY_ALREADY_ROTATED",
    message:
      "This key has already been rotated. Create a new key if another secret is required.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const unauthorizedExample = {
  error: {
    code: "INVALID_API_KEY",
    message: "The API key is missing, invalid, or revoked.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const forbiddenExample = {
  error: {
    code: "INSUFFICIENT_SCOPE",
    message: "This endpoint requires the profile:read scope.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};

registry.registerPath({
  method: "get",
  path: "/api/keys",
  summary: "List API keys",
  responses: {
    200: response(ApiKeyCollectionEnvelope, "Safe API key projections.", {
      data: [apiKeyExample],
      pageInfo: { page: 1, pageSize: 5, total: 5, hasNext: false },
    }),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/keys",
  summary: "Create and reveal an API key",
  request: {
    body: { content: { "application/json": { schema: createApiKeySchema } } },
  },
  responses: {
    201: response(
      RevealedApiKeyEnvelope,
      "The secret is returned by this response only.",
      { data: revealedExample },
    ),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/keys/{id}/rotate",
  summary: "Rotate an API key once",
  request: { params: apiKeyIdParamsSchema },
  responses: {
    200: response(
      RevealedApiKeyEnvelope,
      "The replacement secret is returned once.",
      { data: revealedExample },
    ),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The key does not exist.", keyNotFoundExample),
    409: response(
      ErrorEnvelope,
      "The key was already rotated.",
      rotatedConflictExample,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/keys/{id}/revoke",
  summary: "Revoke an API key",
  request: { params: apiKeyIdParamsSchema },
  responses: {
    200: response(ApiKeyEnvelope, "The revoked key projection.", {
      data: {
        ...apiKeyExample,
        status: "revoked",
        revokedAt: "2026-09-03T09:00:00.000Z",
      },
    }),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The key does not exist.", keyNotFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/usage",
  summary: "List daily API usage",
  request: { query: listUsageQuerySchema },
  responses: {
    200: response(
      UsageCollectionEnvelope,
      "Daily request counts by key and endpoint.",
      {
        data: [
          {
            id: "seed-2026-09-03-0",
            keyId: apiKeyExample.id,
            date: "2026-09-03",
            endpoint: "/api/demo/profile",
            method: "GET",
            requestCount: 42,
          },
        ],
        pageInfo: { page: 1, pageSize: 120, total: 120, hasNext: false },
      },
    ),
    400: response(ErrorEnvelope, "The filter is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/demo/profile",
  summary: "Read the guarded demonstration profile",
  security: [{ ApiKeyBearer: [] }],
  responses: {
    200: response(
      GuardedProfileEnvelope,
      "A scope-protected account profile.",
      {
        data: {
          accountId: "acct_northstar",
          plan: "Scale",
          keyId: apiKeyExample.id,
        },
      },
    ),
    401: response(
      ErrorEnvelope,
      "The API key is invalid.",
      unauthorizedExample,
    ),
    403: response(
      ErrorEnvelope,
      "The key lacks the required scope.",
      forbiddenExample,
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(
  registry.definitions,
).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Northstar developer API",
    version: "1.0.0",
    description:
      "Versionless API-key lifecycle, usage reporting, guarded profile, and notes interface.",
  },
});
