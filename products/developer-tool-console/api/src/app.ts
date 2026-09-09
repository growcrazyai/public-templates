import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createHealthRoutes } from "./health/routes.js";
import {
  createMemoryConsoleState,
  createMemoryKeyRepository,
  type KeyRepository,
} from "./keys/repository.js";
import { createKeyRoutes } from "./keys/routes.js";
import { createKeyService } from "./keys/service.js";
import { logger } from "./lib/logger.js";
import { requireApiKey } from "./middleware/api-key-auth.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { consoleFixture } from "./seed/console-fixture.js";
import {
  createMemoryUsageRepository,
  type UsageRepository,
} from "./usage/repository.js";
import { createUsageRoutes } from "./usage/routes.js";
import { createUsageService } from "./usage/service.js";

export type AppDependencies = {
  notes: NoteRepository;
  keys?: KeyRepository;
  usage?: UsageRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const consoleState = createMemoryConsoleState(consoleFixture);
  const keys = dependencies.keys ?? createMemoryKeyRepository(consoleState);
  const usage = dependencies.usage ?? createMemoryUsageRepository(consoleState);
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
  app.use("/api/keys", createKeyRoutes(createKeyService(keys)));
  app.use("/api/usage", createUsageRoutes(createUsageService(usage)));
  app.get(
    "/api/demo/profile",
    requireApiKey(keys, "profile:read", "/api/demo/profile"),
    (_request, response) => {
      response.json({
        data: {
          accountId: "acct_northstar",
          plan: "Scale",
          keyId: String(response.locals.apiKey.id),
        },
      });
    },
  );
  app.use((_request, _response, next) =>
    next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")),
  );
  app.use(errorHandler);
  return app;
}
