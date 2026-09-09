import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  createInvoiceSchema,
  invoiceIdParamsSchema,
  listInvoicesQuerySchema,
} from "./schema.js";
import type { InvoiceService } from "./service.js";
export function createInvoiceRoutes(service: InvoiceService) {
  const router = Router();
  router.get(
    "/",
    validate({ query: listInvoicesQuerySchema }),
    async (request, response, next) => {
      try {
        response.json(await service.list(request.query as never));
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/",
    validate({ body: createInvoiceSchema }),
    async (request, response, next) => {
      try {
        response.status(201).json({ data: await service.create(request.body) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    "/:id",
    validate({ params: invoiceIdParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.get(String(request.params.id)) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/issue",
    validate({ params: invoiceIdParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.issue(String(request.params.id)) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/void",
    validate({ params: invoiceIdParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.void(String(request.params.id)) });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
