import { Router } from "express";

import { validate } from "../middleware/validate.js";
import { createNotificationSchema, listNotificationsQuerySchema, notificationParamsSchema } from "./schema.js";
import type { NotificationService } from "./service.js";

export function createNotificationRoutes(service: NotificationService): Router {
  const router = Router();
  router.get("/", validate({ query: listNotificationsQuerySchema }), async (request, response, next) => {
    try { response.json(await service.list(request.query as never)); } catch (error) { next(error); }
  });
  router.post("/", validate({ body: createNotificationSchema }), async (request, response, next) => {
    try { response.status(201).json({ data: await service.create(request.body) }); } catch (error) { next(error); }
  });
  router.post("/read-all", async (_request, response, next) => {
    try { response.json({ data: await service.markAllRead() }); } catch (error) { next(error); }
  });
  router.patch("/:id/read", validate({ params: notificationParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.markRead(String(request.params.id)) }); } catch (error) { next(error); }
  });
  return router;
}
