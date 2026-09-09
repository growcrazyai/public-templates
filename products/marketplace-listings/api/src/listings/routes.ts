import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { listingParamsSchema, listListingsQuerySchema, updateListingSchema } from "./schema.js";
import type { ListingService } from "./service.js";

export function createListingRoutes(service: ListingService) {
  const router = Router();
  router.get("/", validate({ query: listListingsQuerySchema }), async (request, response, next) => { try { response.json(await service.list(request.query)); } catch (error) { next(error); } });
  router.get("/:id", validate({ params: listingParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); } });
  router.patch("/:id", validate({ params: listingParamsSchema, body: updateListingSchema }), async (request, response, next) => { try { response.json({ data: await service.update(String(request.params.id), request.body) }); } catch (error) { next(error); } });
  return router;
}
