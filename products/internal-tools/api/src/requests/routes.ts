import { Router } from "express";

import { validate } from "../middleware/validate.js";
import { createRequestSchema, listRequestsQuerySchema, requestParamsSchema, transitionRequestSchema } from "./schema.js";
import type { RequestService } from "./service.js";

export function createRequestRoutes(service: RequestService): Router {
  const router = Router();

  router.get("/", validate({ query: listRequestsQuerySchema }), async (request, response, next) => {
    try { response.json(await service.list(request.query as never)); } catch (error) { next(error); }
  });
  router.post("/", validate({ body: createRequestSchema }), async (request, response, next) => {
    try { response.status(201).json({ data: await service.create(request.body) }); } catch (error) { next(error); }
  });
  router.get("/:id", validate({ params: requestParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); }
  });
  router.post("/:id/transition", validate({ params: requestParamsSchema, body: transitionRequestSchema }), async (request, response, next) => {
    try { response.json({ data: await service.transition(String(request.params.id), request.body) }); } catch (error) { next(error); }
  });

  return router;
}
