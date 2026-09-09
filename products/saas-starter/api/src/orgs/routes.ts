import { Router } from "express";

import { requireAuth } from "../auth/routes.js";
import type { createAuthService } from "../auth/service.js";
import { validate } from "../middleware/validate.js";
import type { createOrgService } from "./service.js";
import {
  createOrganizationSchema,
  inviteSchema,
  organizationParamsSchema,
} from "./schema.js";

type AuthService = ReturnType<typeof createAuthService>;
type OrgService = ReturnType<typeof createOrgService>;

export function createOrgRoutes(
  service: OrgService,
  authService: AuthService,
): Router {
  const router = Router();
  router.get("/", async (request, response, next) => {
    try {
      const auth = await requireAuth(authService, request);
      response.json({ data: await service.list(auth.user.id) });
    } catch (error) {
      next(error);
    }
  });
  router.post(
    "/",
    validate({ body: createOrganizationSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(authService, request);
        response
          .status(201)
          .json({
            data: await service.create(auth.user.id, request.body.name),
          });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/switch",
    validate({ params: organizationParamsSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(authService, request);
        response.json({
          data: await service.switchOrganization(
            auth.user.id,
            String(request.params.id),
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    "/:id/invitations",
    validate({ params: organizationParamsSchema, body: inviteSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(authService, request);
        response
          .status(201)
          .json({
            data: await service.invite(
              auth.user.id,
              String(request.params.id),
              request.body.email,
              request.body.role,
            ),
          });
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}
