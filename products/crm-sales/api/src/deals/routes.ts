import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { changeDealStageSchema, dealParamsSchema, listDealsQuerySchema } from "./schema.js";
import type { DealService } from "./service.js";

export function createDealRoutes(service: DealService) { const router = Router(); router.get("/", validate({ query: listDealsQuerySchema }), async (req, res, next) => { try { res.json(await service.list(req.query as never)); } catch (error) { next(error); } }); router.get("/:id", validate({ params: dealParamsSchema }), async (req, res, next) => { try { res.json({ data: await service.get(String(req.params.id)) }); } catch (error) { next(error); } }); router.patch("/:id/stage", validate({ params: dealParamsSchema, body: changeDealStageSchema }), async (req, res, next) => { try { res.json({ data: await service.changeStage(String(req.params.id), req.body) }); } catch (error) { next(error); } }); return router; }
