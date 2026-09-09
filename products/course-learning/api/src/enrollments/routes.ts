import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createEnrollmentSchema, listEnrollmentsQuerySchema } from "./schema.js";
import type { EnrollmentService } from "./service.js";
export function createEnrollmentRoutes(service: EnrollmentService) { const router = Router(); router.get("/", validate({ query: listEnrollmentsQuerySchema }), async (request, response, next) => { try { response.json({ data: await service.list(String(request.query.learnerId)) }); } catch (error) { next(error); } }); router.post("/", validate({ body: createEnrollmentSchema }), async (request, response, next) => { try { response.status(201).json({ data: await service.create(request.body) }); } catch (error) { next(error); } }); return router; }
