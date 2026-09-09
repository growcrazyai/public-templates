import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { AppError } from "./errors/app-error.js";
import { createMemoryCartRepository, type CartRepository } from "./cart/repository.js";
import { createCartRoutes } from "./cart/routes.js";
import { createCartService } from "./cart/service.js";
import { createHealthRoutes } from "./health/routes.js";
import { logger } from "./lib/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { originGuard } from "./middleware/origin-guard.js";
import { requestContext } from "./middleware/request-context.js";
import { createNoteRoutes } from "./notes/routes.js";
import type { NoteRepository } from "./notes/repository.js";
import { createNoteService } from "./notes/service.js";
import { openApiDocument } from "./openapi/registry.js";
import { createMemoryCommerceState, createMemoryOrderRepository, type OrderRepository } from "./orders/repository.js";
import { createOrderRoutes } from "./orders/routes.js";
import { createOrderService } from "./orders/service.js";
import { createMemoryProductRepository, type ProductRepository } from "./products/repository.js";
import { createProductRoutes } from "./products/routes.js";
import { createProductService } from "./products/service.js";
import { commerceFixture } from "./seed/commerce-fixture.js";

export type AppDependencies = {
  notes: NoteRepository;
  products?: ProductRepository;
  cart?: CartRepository;
  orders?: OrderRepository;
  pingDatabase?: () => Promise<boolean>;
};

export function createApp(dependencies: AppDependencies): Express {
  const state = createMemoryCommerceState(commerceFixture);
  const products = dependencies.products ?? createMemoryProductRepository(state);
  const cart = dependencies.cart ?? createMemoryCartRepository(state);
  const orders = dependencies.orders ?? createMemoryOrderRepository(state);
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
  app.use("/api/products", createProductRoutes(createProductService(products)));
  app.use("/api/cart", createCartRoutes(createCartService(cart)));
  app.use("/api", createOrderRoutes(createOrderService(orders)));
  app.use((_request, _response, next) => next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found.")));
  app.use(errorHandler);
  return app;
}
