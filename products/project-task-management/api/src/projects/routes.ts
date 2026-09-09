import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { projectParamsSchema } from "./schema.js";
import type { ProjectService } from "./service.js";
export function createProjectRoutes(service: ProjectService) { const router = Router(); router.get("/projects", async (_request, response, next) => { try { response.json({ data: await service.list() }); } catch (error) { next(error); } }); router.get("/projects/:id", validate({ params: projectParamsSchema }), async (request, response, next) => { try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); } }); router.get("/people", async (_request, response, next) => { try { response.json({ data: await service.people() }); } catch (error) { next(error); } }); return router; }
