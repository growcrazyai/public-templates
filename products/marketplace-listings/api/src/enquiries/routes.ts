import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createEnquirySchema, enquiryParamsSchema, listEnquiriesQuerySchema, updateOfferStatusSchema } from "./schema.js";
import type { EnquiryService } from "./service.js";

export function createEnquiryRoutes(service: EnquiryService) {
  const router = Router();
  router.get("/", validate({ query: listEnquiriesQuerySchema }), async (request, response, next) => { try { response.json(await service.list(request.query)); } catch (error) { next(error); } });
  router.post("/", validate({ body: createEnquirySchema }), async (request, response, next) => { try { response.status(201).json({ data: await service.create(request.body) }); } catch (error) { next(error); } });
  router.get("/:id", validate({ params: enquiryParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); } });
  router.patch("/:id/status", validate({ params: enquiryParamsSchema, body: updateOfferStatusSchema }), async (request, response, next) => { try { response.json({ data: await service.updateStatus(String(request.params.id), request.body) }); } catch (error) { next(error); } });
  return router;
}
