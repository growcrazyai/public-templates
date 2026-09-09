import { Router } from "express";

import { validate } from "../middleware/validate.js";
import {
  completeStepSchema,
  jobChecklistParamsSchema,
  stepParamsSchema,
} from "./schema.js";
import type { ChecklistService } from "./service.js";

export function createJobChecklistRoutes(service: ChecklistService): Router {
  const router = Router();
  router.get(
    "/:jobId/checklist",
    validate({ params: jobChecklistParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.list(String(request.params.jobId)),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export function createChecklistRoutes(service: ChecklistService): Router {
  const router = Router();
  router.patch(
    "/:stepId",
    validate({ params: stepParamsSchema, body: completeStepSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.complete(
            String(request.params.stepId),
            request.body,
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
