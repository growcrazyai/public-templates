import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createCommentSchema, listCommentsQuerySchema } from "./schema.js";
import type { CommentService } from "./service.js";
export function createCommentRoutes(service: CommentService) { const router = Router(); router.get("/", validate({ query: listCommentsQuerySchema }), async (request, response, next) => { try { response.json(await service.list(request.query)); } catch (error) { next(error); } }); router.post("/", validate({ body: createCommentSchema }), async (request, response, next) => { try { response.status(201).json({ data: await service.create(request.body) }); } catch (error) { next(error); } }); return router; }
