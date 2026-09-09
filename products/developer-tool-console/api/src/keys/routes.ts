import { Router } from "express";

import { validate } from "../middleware/validate.js";
import { apiKeyIdParamsSchema, createApiKeySchema } from "./schema.js";
import type { KeyService } from "./service.js";

export function createKeyRoutes(service: KeyService): Router {
  const router = Router();
  router.get("/", async (_request, response, next) => {
    try {
      response.json(await service.list());
    } catch (error) {
      next(error);
    }
  });
  router.post(
    "/",
    validate({ body: createApiKeySchema }),
    async (request, response, next) => {
      try {
        response.status(201).json({ data: await service.create(request.body) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/rotate",
    validate({ params: apiKeyIdParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.rotate(String(request.params.id)),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/revoke",
    validate({ params: apiKeyIdParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.revoke(String(request.params.id)),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
