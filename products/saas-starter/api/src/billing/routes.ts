import { Router } from "express";

import { requireAuth } from "../auth/routes.js";
import type { createAuthService } from "../auth/service.js";
import { validate } from "../middleware/validate.js";
import type { createBillingService } from "./service.js";
import {
  checkoutSchema,
  entitlementParamsSchema,
  webhookSchema,
} from "./schema.js";

type AuthService = ReturnType<typeof createAuthService>;
type BillingService = ReturnType<typeof createBillingService>;

export function createBillingRoutes(
  service: BillingService,
  authService: AuthService,
): Router {
  const router = Router();
  router.get("/plans", (_request, response) =>
    response.json({ data: service.plans() }),
  );
  router.get("/subscription", async (request, response, next) => {
    try {
      const auth = await requireAuth(authService, request);
      response.json({ data: await service.subscription(auth.user.id) });
    } catch (error) {
      next(error);
    }
  });
  router.get("/invoices", async (request, response, next) => {
    try {
      const auth = await requireAuth(authService, request);
      response.json({ data: await service.invoices(auth.user.id) });
    } catch (error) {
      next(error);
    }
  });
  router.get(
    "/entitlements/:key",
    validate({ params: entitlementParamsSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(authService, request);
        response.json({
          data: await service.entitlement(
            auth.user.id,
            String(request.params.key),
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/checkout",
    validate({ body: checkoutSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(authService, request);
        response
          .status(201)
          .json({
            data: await service.checkout(
              auth.user.id,
              request.body.planId,
              request.body.interval,
            ),
          });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post("/portal", async (request, response, next) => {
    try {
      const auth = await requireAuth(authService, request);
      response.status(201).json({ data: await service.portal(auth.user.id) });
    } catch (error) {
      next(error);
    }
  });
  router.post(
    "/webhook",
    validate({ body: webhookSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.webhook(
            request.body,
            request.header("x-demo-signature"),
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
