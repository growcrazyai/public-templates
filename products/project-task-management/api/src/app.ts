import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { createCommentRoutes } from "./comments/routes.js";
import { createMemoryCommentRepository, type CommentRepository } from "./comments/repository.js";
import { createCommentService } from "./comments/service.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { createMemoryProjectRepository, type ProjectRepository } from "./projects/repository.js";
import { createProjectRoutes } from "./projects/routes.js";
import { createProjectService } from "./projects/service.js";
import { workFixture } from "./seed/work-fixture.js";
import { createMemoryTaskRepository, createMemoryWorkState, type TaskRepository } from "./tasks/repository.js";
import { createTaskRoutes } from "./tasks/routes.js";
import { createTaskService } from "./tasks/service.js";

export type AppDependencies = {
  notes: NoteRepository;
  projects?: ProjectRepository;
  tasks?: TaskRepository;
  comments?: CommentRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const workState = createMemoryWorkState(workFixture);
  const projects = dependencies.projects ?? createMemoryProjectRepository(workState);
  const tasks = dependencies.tasks ?? createMemoryTaskRepository(workState);
  const comments = dependencies.comments ?? createMemoryCommentRepository(workState);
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
  app.use("/health", createHealthRoutes(dependencies.pingDatabase ?? (async () => true)));
  app.get("/metrics", (_request, response) => {
    response
      .type("text/plain; version=0.0.4")
      .send(
        `# TYPE web_app_http_requests_total counter\nweb_app_http_requests_total ${requests}\n` +
          `# TYPE web_app_process_uptime_seconds gauge\nweb_app_process_uptime_seconds ${Math.floor(process.uptime())}\n`,
      );
  });
  app.get("/openapi.json", (_request, response) => response.json(openApiDocument));
  app.use("/api/notes", createNoteRoutes(createNoteService(dependencies.notes)));
  app.use("/api", createProjectRoutes(createProjectService(projects)));
  app.use("/api/tasks", createTaskRoutes(createTaskService(tasks)));
  app.use("/api/comments", createCommentRoutes(createCommentService(comments)));
  app.use((_request, _response, next) => next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")));
  app.use(errorHandler);
  return app;
}
