import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createActivitySchema, listActivitiesQuerySchema } from "./schema.js";
import type { ActivityService } from "./service.js";

export function createActivityRoutes(service: ActivityService) { const router = Router(); router.get("/", validate({ query: listActivitiesQuerySchema }), async (req, res, next) => { try { res.json(await service.list(req.query as never)); } catch (error) { next(error); } }); router.post("/", validate({ body: createActivitySchema }), async (req, res, next) => { try { res.status(201).json({ data: await service.create(req.body) }); } catch (error) { next(error); } }); return router; }
