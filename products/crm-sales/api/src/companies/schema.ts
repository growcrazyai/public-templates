import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const companySchema = z.object({
  id: z.string().length(24), name: z.string().min(1).max(120), domain: z.string().min(3).max(120),
  industry: z.string().min(1).max(80), employeeCount: z.number().int().positive(), city: z.string().min(1).max(80),
  createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
}).strict();
export type Company = z.infer<typeof companySchema>;

export const listCompaniesQuerySchema = z.object({
  q: z.string().trim().max(120).default(""), industry: z.string().trim().max(80).optional(),
  sort: z.enum(["name-asc", "name-desc", "updated-desc"]).default("name-asc"), page: z.coerce.number().int().min(1).default(1),
}).strict();
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;
export const companyParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
