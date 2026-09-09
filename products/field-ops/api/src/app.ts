import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { createJobRoutes } from "./jobs/routes.js";
import { createJobService } from "./jobs/service.js";
import {
  createMemoryJobRepository,
  type JobRepository,
} from "./jobs/repository.js";
import {
  createChecklistRoutes,
  createJobChecklistRoutes,
} from "./checklists/routes.js";
import { createChecklistService } from "./checklists/service.js";
import {
  createMemoryChecklistRepository,
  type ChecklistRepository,
} from "./checklists/repository.js";
import { createCaptureRoutes } from "./captures/routes.js";
import { createCaptureService } from "./captures/service.js";
import {
  createMemoryCaptureRepository,
  type CaptureRepository,
} from "./captures/repository.js";

export type AppDependencies = {
  notes: NoteRepository;
  jobs?: JobRepository;
  checklists?: ChecklistRepository;
  captures?: CaptureRepository;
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
  const jobs = dependencies.jobs ?? createMemoryJobRepository([]);
  const checklists =
    dependencies.checklists ?? createMemoryChecklistRepository([], []);
  const captures = dependencies.captures ?? createMemoryCaptureRepository();
  app.use(
    "/api/jobs",
    createJobChecklistRoutes(createChecklistService(checklists)),
  );
  app.use("/api/jobs", createJobRoutes(createJobService(jobs)));
  app.use(
    "/api/checklists",
    createChecklistRoutes(createChecklistService(checklists)),
  );
  app.use(
    "/api/captures",
    createCaptureRoutes(createCaptureService(captures, checklists)),
  );
  app.use((_request, _response, next) =>
    next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")),
  );
  app.use(errorHandler);
  return app;
}
