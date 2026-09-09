import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { sellerParamsSchema } from "./schema.js";
import type { SellerService } from "./service.js";

export function createSellerRoutes(service: SellerService) {
  const router = Router();
  router.get("/", async (_request, response, next) => { try { response.json({ data: await service.list() }); } catch (error) { next(error); } });
  router.get("/:id", validate({ params: sellerParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); } });
  return router;
}
