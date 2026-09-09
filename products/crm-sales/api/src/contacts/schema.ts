import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const contactSchema = z.object({
  id: z.string().length(24), name: z.string().min(1).max(120), email: z.email(), title: z.string().min(1).max(120),
  phone: z.string().min(7).max(40), companyId: z.string().length(24), companyName: z.string().min(1).max(120),
  ownerName: z.string().min(1).max(100), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
}).strict();
export type Contact = z.infer<typeof contactSchema>;

export const listContactsQuerySchema = z.object({
  q: z.string().trim().max(120).default(""), companyId: z.string().length(24).optional(),
  sort: z.enum(["name-asc", "name-desc", "updated-desc"]).default("name-asc"), page: z.coerce.number().int().min(1).default(1),
}).strict();
export type ListContactsQuery = z.infer<typeof listContactsQuerySchema>;
export const contactParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
