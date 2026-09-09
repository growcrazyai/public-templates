import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import type { AuthDeliveryAdapter } from "./auth/email-templates.js";
import { AppError } from "./errors/app-error.js";
import type { AuthRepository } from "./auth/repository.js";
import { createAuthRoutes } from "./auth/routes.js";
import { createAuthService } from "./auth/service.js";
import type { BillingRepository } from "./billing/repository.js";
import { createBillingRoutes } from "./billing/routes.js";
import { createBillingService } from "./billing/service.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import type { OrgRepository } from "./orgs/repository.js";
import { createOrgRoutes } from "./orgs/routes.js";
import { createOrgService } from "./orgs/service.js";
import { openApiDocument } from "./openapi/registry.js";

export type AppDependencies = {
  notes: NoteRepository;
  auth?: AuthRepository;
  authDelivery?: AuthDeliveryAdapter;
  orgs?: OrgRepository;
  billing?: BillingRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(requestContext);
  app.use(pinoHttp({ logger }));
  let requests = 0;
  app.use((_request, _response, next) => {
    requests += 1;
    next();
  });
  app.use(originGuard);
  app.use(express.json({ limit: "1mb" }));
  app.use(
    "/health",
    createHealthRoutes(dependencies.pingDatabase ?? (async () => true)),
  );
  app.get("/metrics", (_request, response) => {
    response
      .type("text/plain; version=0.0.4")
      .send(
        `# TYPE web_app_http_requests_total counter\nweb_app_http_requests_total ${requests}\n` +
          `# TYPE web_app_process_uptime_seconds gauge\nweb_app_process_uptime_seconds ${Math.floor(process.uptime())}\n`,
      );
  });
  app.get("/openapi.json", (_request, response) =>
    response.json(openApiDocument),
  );
  app.use(
    "/api/notes",
    createNoteRoutes(createNoteService(dependencies.notes)),
  );
  if (dependencies.auth) {
    const auth = createAuthService(
      dependencies.auth,
      dependencies.authDelivery,
    );
    const billing = dependencies.billing
      ? createBillingService(dependencies.billing, auth)
      : undefined;
    app.use("/api/auth", createAuthRoutes(auth));
    if (dependencies.orgs)
      app.use(
        "/api/orgs",
        createOrgRoutes(
          createOrgService(
            dependencies.orgs,
            auth,
            billing?.provisionOrganization,
          ),
          auth,
        ),
      );
    if (billing) app.use("/api/billing", createBillingRoutes(billing, auth));
  }
  app.use((_request, _response, next) =>
    next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")),
  );
  app.use(errorHandler);
  return app;
}
