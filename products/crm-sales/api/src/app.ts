import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createMemoryActivityRepository, type ActivityRepository } from "./activities/repository.js";
import { createActivityRoutes } from "./activities/routes.js";
import { createActivityService } from "./activities/service.js";
import { createMemoryCompanyRepository, type CompanyRepository } from "./companies/repository.js";
import { createCompanyRoutes } from "./companies/routes.js";
import { createCompanyService } from "./companies/service.js";
import { createMemoryContactRepository, type ContactRepository } from "./contacts/repository.js";
import { createContactRoutes } from "./contacts/routes.js";
import { createContactService } from "./contacts/service.js";
import { createMemoryDealRepository, type DealRepository } from "./deals/repository.js";
import { createDealRoutes } from "./deals/routes.js";
import { createDealService } from "./deals/service.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { crmFixture } from "./seed/crm-fixture.js";

export type AppDependencies = {
  notes: NoteRepository;
  activities?: ActivityRepository;
  companies?: CompanyRepository;
  contacts?: ContactRepository;
  deals?: DealRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const activities = dependencies.activities ?? createMemoryActivityRepository(crmFixture.activities);
  const companies = dependencies.companies ?? createMemoryCompanyRepository(crmFixture.companies);
  const contacts = dependencies.contacts ?? createMemoryContactRepository(crmFixture.contacts);
  const deals = dependencies.deals ?? createMemoryDealRepository(crmFixture.deals);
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
  app.use("/api/activities", createActivityRoutes(createActivityService(activities)));
  app.use("/api/companies", createCompanyRoutes(createCompanyService(companies)));
  app.use("/api/contacts", createContactRoutes(createContactService(contacts)));
  app.use("/api/deals", createDealRoutes(createDealService(deals, activities)));
  app.use((_request, _response, next) => next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")));
  app.use(errorHandler);
  return app;
}
