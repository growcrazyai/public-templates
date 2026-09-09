import { Router, type Request } from "express";

import { AppError } from "../errors/app-error.js";
import { validate } from "../middleware/validate.js";
import type { createAuthService } from "./service.js";
import {
  changePasswordSchema,
  emailSchema,
  profileSchema,
  registrationSchema,
  resetPasswordSchema,
  sessionParamsSchema,
  signInSchema,
  tokenSchema,
} from "./schema.js";

type AuthService = ReturnType<typeof createAuthService>;
const cookieName = "saas_session";

export function createAuthRoutes(service: AuthService): Router {
  const router = Router();

  router.post(
    "/session",
    validate({ body: signInSchema }),
    async (request, response, next) => {
      try {
        const { token, user, session } = await service.signIn(request.body);
        response
          .status(201)
          .setHeader("set-cookie", sessionCookie(token, session.expiresAt))
          .json({
            data: {
              user,
              session: {
                id: session.id,
                expiresAt: session.expiresAt,
                current: true,
              },
            },
          });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/session", async (request, response, next) => {
    try {
      const auth = await requireAuth(service, request);
      response.json({
        data: {
          user: auth.user,
          session: {
            id: auth.session.id,
            expiresAt: auth.session.expiresAt,
            current: true,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/session", async (request, response, next) => {
    try {
      const auth = await requireAuth(service, request);
      await service.signOut(auth.tokenHash);
      response.status(204).setHeader("set-cookie", clearSessionCookie()).end();
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/registration",
    validate({ body: registrationSchema }),
    async (request, response, next) => {
      try {
        response
          .status(201)
          .json({ data: await service.register(request.body) });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/password/forgot",
    validate({ body: emailSchema }),
    async (request, response, next) => {
      try {
        response
          .status(202)
          .json({
            data: await service.requestPasswordReset(request.body.email),
          });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/password/reset",
    validate({ body: resetPasswordSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.resetPassword(
            request.body.token,
            request.body.password,
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/verify-email",
    validate({ body: tokenSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.verifyEmail(request.body.token) });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/verification/resend",
    validate({ body: emailSchema }),
    async (request, response, next) => {
      try {
        response
          .status(202)
          .json({ data: await service.resendVerification(request.body.email) });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/profile",
    validate({ body: profileSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(service, request);
        response.json({
          data: await service.updateProfile(auth.user.id, request.body.name),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/password/change",
    validate({ body: changePasswordSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(service, request);
        response.json({
          data: await service.changePassword(
            auth.user.id,
            auth.session.id,
            request.body.currentPassword,
            request.body.password,
          ),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/sessions", async (request, response, next) => {
    try {
      const auth = await requireAuth(service, request);
      response.json({ data: await service.listSessions(auth.session) });
    } catch (error) {
      next(error);
    }
  });

  router.delete(
    "/sessions/:id",
    validate({ params: sessionParamsSchema }),
    async (request, response, next) => {
      try {
        const auth = await requireAuth(service, request);
        if (
          !(await service.revokeSession(
            String(request.params.id),
            auth.user.id,
          ))
        ) {
          throw new AppError(404, "SESSION_NOT_FOUND", "Session not found.");
        }
        response.status(204).end();
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}

export function sessionToken(request: Request) {
  const authorization = request.header("authorization");
  if (authorization?.startsWith("Bearer ")) return authorization.slice(7);
  const cookie = request.header("cookie") ?? "";
  return cookie
    .split(";")
    .map((part) => part.trim().split("="))
    .find(([name]) => name === cookieName)?.[1];
}

export function requireAuth(service: AuthService, request: Request) {
  return service.authenticate(sessionToken(request));
}

function sessionCookie(token: string, expiresAt: string) {
  const maxAge = Math.max(
    0,
    Math.floor((Date.parse(expiresAt) - Date.now()) / 1000),
  );
  return `${cookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function clearSessionCookie() {
  return `${cookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}
