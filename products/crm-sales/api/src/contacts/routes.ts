import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { contactParamsSchema, listContactsQuerySchema } from "./schema.js";
import type { ContactService } from "./service.js";

export function createContactRoutes(service: ContactService) { const router = Router(); router.get("/", validate({ query: listContactsQuerySchema }), async (req, res, next) => { try { res.json(await service.list(req.query as never)); } catch (error) { next(error); } }); router.get("/:id", validate({ params: contactParamsSchema }), async (req, res, next) => { try { res.json({ data: await service.get(String(req.params.id)) }); } catch (error) { next(error); } }); return router; }
