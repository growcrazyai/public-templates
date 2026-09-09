import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { companyParamsSchema, listCompaniesQuerySchema } from "./schema.js";
import type { CompanyService } from "./service.js";

export function createCompanyRoutes(service: CompanyService) { const router = Router(); router.get("/", validate({ query: listCompaniesQuerySchema }), async (req, res, next) => { try { res.json(await service.list(req.query as never)); } catch (error) { next(error); } }); router.get("/:id", validate({ params: companyParamsSchema }), async (req, res, next) => { try { res.json({ data: await service.get(String(req.params.id)) }); } catch (error) { next(error); } }); return router; }
