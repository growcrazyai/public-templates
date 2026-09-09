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
  createNotificationSchema,
  listNotificationsQuerySchema,
  notificationParamsSchema,
  notificationSchema,
} from "../notifications/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Item = registry.register("Item", noteSchema);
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
const ItemEnvelope = registry.register(
  "ItemEnvelope",
  z.object({ data: Item }).strict(),
);
const ItemCollectionEnvelope = registry.register(
  "ItemCollectionEnvelope",
  z.object({ data: z.array(Item), pageInfo: PageInfo }).strict(),
);
const Notification = registry.register("Notification", notificationSchema);
const NotificationEnvelope = registry.register(
  "NotificationEnvelope",
  z.object({ data: Notification }).strict(),
);
const NotificationPageInfo = registry.register(
  "NotificationPageInfo",
  z
    .object({ nextCursor: z.string().nullable(), hasMore: z.boolean() })
    .strict(),
);
const NotificationCollectionEnvelope = registry.register(
  "NotificationCollectionEnvelope",
  z
    .object({
      data: z.array(Notification),
      pageInfo: NotificationPageInfo,
      meta: z.object({ unreadCount: z.number().int() }).strict(),
    })
    .strict(),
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
    code: "ITEM_NOT_FOUND",
    message: "Item not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const conflictExample = {
  error: {
    code: "ITEM_CONFLICT",
    message:
      "This item changed after you opened it. Review the latest version and try again.",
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
const itemExample = {
  id: "65a000000000000000000001",
  title: "Release checklist",
  body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
  pinned: true,
  status: "in-progress",
  priority: "high",
  createdAt: "2026-08-31T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};

registry.registerPath({
  method: "get",
  path: "/api/items",
  summary: "List items",
  request: { query: listNotesQuerySchema },
  responses: {
    200: response(ItemCollectionEnvelope, "A page of items.", {
      data: [itemExample],
      pageInfo: { page: 1, pageSize: 10, total: 20, hasNext: true },
    }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/items",
  summary: "Create an item",
  request: {
    body: { content: { "application/json": { schema: createNoteSchema } } },
  },
  responses: {
    201: response(ItemEnvelope, "The created item.", { data: itemExample }),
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
  path: "/api/items/{id}",
  summary: "Get an item",
  request: { params: noteParamsSchema },
  responses: {
    200: response(ItemEnvelope, "The requested item.", { data: itemExample }),
    400: response(
      ErrorEnvelope,
      "The item identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The item does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/items/{id}",
  summary: "Update an item",
  request: {
    params: noteParamsSchema,
    body: { content: { "application/json": { schema: updateNoteSchema } } },
  },
  responses: {
    200: response(ItemEnvelope, "The updated item.", { data: itemExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    404: response(ErrorEnvelope, "The item does not exist.", notFoundExample),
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
  path: "/api/items/{id}",
  summary: "Delete an item",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The item was deleted." },
    400: response(
      ErrorEnvelope,
      "The item identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The item does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

const notificationExample = {
  id: "66b000000000000000000001",
  title: "Release checklist changed",
  body: "Mina moved the release checklist into progress.",
  deepLink: "/notes/65a000000000000000000001",
  itemId: "65a000000000000000000001",
  targetValid: true,
  createdAt: "2026-09-03T10:10:00.000Z",
  expiresAt: null,
  readAt: null,
};

registry.registerPath({
  method: "get",
  path: "/api/notifications",
  summary: "List notifications",
  request: { query: listNotificationsQuerySchema },
  responses: {
    200: response(
      NotificationCollectionEnvelope,
      "A cursor page of inbox notifications.",
      {
        data: [notificationExample],
        pageInfo: {
          nextCursor:
            "WyIyMDI2LTA5LTAzVDEwOjEwOjAwLjAwMFoiLCI2NmIwMDAwMDAwMDAwMDAwMDAwMDAwMDEiXQ",
          hasMore: true,
        },
        meta: { unreadCount: 7 },
      },
    ),
    400: response(
      ErrorEnvelope,
      "The cursor or limit is invalid.",
      validationExample,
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
  path: "/api/notifications",
  summary: "Create a notification",
  request: {
    body: {
      content: { "application/json": { schema: createNotificationSchema } },
    },
  },
  responses: {
    201: response(NotificationEnvelope, "The created notification.", {
      data: notificationExample,
    }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/notifications/{id}/read",
  summary: "Mark a notification read",
  request: { params: notificationParamsSchema },
  responses: {
    200: response(NotificationEnvelope, "The read notification.", {
      data: { ...notificationExample, readAt: "2026-09-03T10:30:00.000Z" },
    }),
    400: response(
      ErrorEnvelope,
      "The identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The notification does not exist.", {
      error: {
        code: "NOTIFICATION_NOT_FOUND",
        message: "Notification not found.",
        requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
      },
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
  path: "/api/notifications/read-all",
  summary: "Mark every active notification read",
  responses: {
    200: response(
      z
        .object({ data: z.object({ markedRead: z.number().int() }).strict() })
        .strict(),
      "The number of notifications changed.",
      { data: { markedRead: 7 } },
    ),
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
    title: "Pocketdesk companion API",
    version: "1.0.0",
    description:
      "Versionless item workflows, notification inbox, and operational health interface.",
  },
});
