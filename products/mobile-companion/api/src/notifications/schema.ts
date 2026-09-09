import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const notificationSchema = z.object({
  id: z.string().length(24),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
  deepLink: z.string().startsWith("/").max(240),
  itemId: z.string().length(24).nullable(),
  targetValid: z.boolean(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  readAt: z.iso.datetime().nullable(),
}).strict();

export type Notification = z.infer<typeof notificationSchema>;

export const createNotificationSchema = notificationSchema.pick({
  title: true,
  body: true,
  deepLink: true,
  itemId: true,
  expiresAt: true,
});
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

export const listNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(10),
  cursor: z.string().max(200).optional(),
}).strict();
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

export const notificationParamsSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/),
}).strict();
