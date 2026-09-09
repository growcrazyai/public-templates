import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createMemoryAvailabilityRepository, type AvailabilityRepository } from "./availability/repository.js";
import { createAvailabilityRoutes } from "./availability/routes.js";
import { createAvailabilityService } from "./availability/service.js";
import { createMemoryBookingRepository, type BookingRepository } from "./bookings/repository.js";
import { createBookingRoutes } from "./bookings/routes.js";
import { createBookingService } from "./bookings/service.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { schedulingFixture } from "./seed/scheduling-fixture.js";
import { createMemoryServiceRepository, type ServiceRepository } from "./services/repository.js";
import { createServiceRoutes } from "./services/routes.js";
import { createServiceService } from "./services/service.js";

export type AppDependencies = {
  notes: NoteRepository;
  services?: ServiceRepository; availability?: AvailabilityRepository; bookings?: BookingRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const services = dependencies.services ?? createMemoryServiceRepository(schedulingFixture.services);
  const availabilityRepository = dependencies.availability ?? createMemoryAvailabilityRepository(schedulingFixture.rules, schedulingFixture.exceptions);
  const bookings = dependencies.bookings ?? createMemoryBookingRepository(schedulingFixture.bookings);
  const availability = createAvailabilityService(availabilityRepository, services, bookings);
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
  app.use("/api/services", createServiceRoutes(createServiceService(services)));
  app.use("/api/availability", createAvailabilityRoutes(availability));
  app.use("/api/bookings", createBookingRoutes(createBookingService(bookings, services, availability)));
  app.use((_request, _response, next) => next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")));
  app.use(errorHandler);
  return app;
}
