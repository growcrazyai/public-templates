import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { clientIdParamsSchema } from "./schema.js";
import type { ClientService } from "./service.js";
export function createClientRoutes(service: ClientService) {
  const router = Router();
  router.get("/", async (_request, response, next) => {
    try {
      response.json(await service.list());
    } catch (error) {
      next(error);
    }
  });
  router.get(
    "/:id",
    validate({ params: clientIdParamsSchema }),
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
