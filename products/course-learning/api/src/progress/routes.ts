import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { completeLessonSchema, listProgressQuerySchema } from "./schema.js";
import type { ProgressService } from "./service.js";
export function createProgressRoutes(service: ProgressService) { const router = Router(); router.get("/", validate({ query: listProgressQuerySchema }), async (request, response, next) => { try { response.json({ data: await service.list(String(request.query.learnerId), String(request.query.courseId)) }); } catch (error) { next(error); } }); router.post("/complete", validate({ body: completeLessonSchema }), async (request, response, next) => { try { response.json({ data: await service.complete(request.body) }); } catch (error) { next(error); } }); return router; }
