import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { listUsageQuerySchema } from "./schema.js";
import type { UsageService } from "./service.js";

export function createUsageRoutes(service: UsageService): Router {
  const router = Router();
  router.get(
    "/",
    validate({ query: listUsageQuerySchema }),
    async (request, response, next) => {
      try {
        response.json(await service.list(request.query as never));
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
