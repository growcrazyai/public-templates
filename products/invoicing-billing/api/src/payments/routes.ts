import { Router } from "express";
import { validate } from "../middleware/validate.js";
import {
  createCheckoutSchema,
  paymentEventSchema,
  sessionParamsSchema,
} from "./schema.js";
import type { PaymentService } from "./service.js";
export function createPaymentRoutes(service: PaymentService) {
  const router = Router();
  router.get("/", async (_request, response, next) => {
    try {
      response.json(await service.list());
    } catch (error) {
      next(error);
    }
  });
  router.post(
    "/checkout",
    validate({ body: createCheckoutSchema }),
    async (request, response, next) => {
      try {
        response
          .status(201)
          .json({ data: await service.checkout(request.body) });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/webhook",
    validate({ body: paymentEventSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.webhook(
            request.body,
            request.header("x-fake-signature"),
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/fake-complete/:id",
    validate({ params: sessionParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.fakeComplete(String(request.params.id)),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
