import { Router } from "express";

import { validate } from "../middleware/validate.js";
import { jobParamsSchema, listJobsQuerySchema } from "./schema.js";
import type { JobService } from "./service.js";

export function createJobRoutes(service: JobService): Router {
  const router = Router();
  router.get(
    "/",
    validate({ query: listJobsQuerySchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.list(request.query as never) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    "/:id",
    validate({ params: jobParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.get(String(request.params.id)) });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
