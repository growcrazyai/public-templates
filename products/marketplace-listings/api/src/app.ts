import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { createMemoryEnquiryRepository, createMemoryMarketplaceState, type EnquiryRepository } from "./enquiries/repository.js";
import { createEnquiryRoutes } from "./enquiries/routes.js";
import { createEnquiryService } from "./enquiries/service.js";
import { createMemoryListingRepository, type ListingRepository } from "./listings/repository.js";
import { createListingRoutes } from "./listings/routes.js";
import { createListingService } from "./listings/service.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { marketplaceFixture } from "./seed/marketplace-fixture.js";
import { createMemorySellerRepository, type SellerRepository } from "./sellers/repository.js";
import { createSellerRoutes } from "./sellers/routes.js";
import { createSellerService } from "./sellers/service.js";

export type AppDependencies = {
  notes: NoteRepository;
  sellers?: SellerRepository;
  listings?: ListingRepository;
  enquiries?: EnquiryRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const marketplaceState = createMemoryMarketplaceState(marketplaceFixture);
  const sellers = dependencies.sellers ?? createMemorySellerRepository(marketplaceState);
  const listings = dependencies.listings ?? createMemoryListingRepository(marketplaceState);
  const enquiries = dependencies.enquiries ?? createMemoryEnquiryRepository(marketplaceState);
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
  app.use("/api/sellers", createSellerRoutes(createSellerService(sellers)));
  app.use("/api/listings", createListingRoutes(createListingService(listings)));
  app.use("/api/enquiries", createEnquiryRoutes(createEnquiryService(enquiries)));
  app.use((_request, _response, next) => next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")));
  app.use(errorHandler);
  return app;
}
