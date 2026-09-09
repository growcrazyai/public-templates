import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const dealStageSchema = z.enum(["lead", "qualified", "proposal", "won", "lost"]);
export const dealSchema = z.object({
  id: z.string().length(24), name: z.string().min(1).max(140), companyId: z.string().length(24), companyName: z.string().min(1).max(120),
  contactId: z.string().length(24), contactName: z.string().min(1).max(120), ownerName: z.string().min(1).max(100),
  stage: dealStageSchema, value: z.number().positive().max(100_000_000), expectedClose: z.iso.date(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
}).strict();
export type Deal = z.infer<typeof dealSchema>;
export type DealStage = z.infer<typeof dealStageSchema>;

export const listDealsQuerySchema = z.object({
  q: z.string().trim().max(120).default(""), stage: dealStageSchema.optional(), companyId: z.string().length(24).optional(),
  sort: z.enum(["value-desc", "value-asc", "updated-desc", "close-asc"]).default("value-desc"), page: z.coerce.number().int().min(1).default(1),
}).strict();
export type ListDealsQuery = z.infer<typeof listDealsQuerySchema>;
export const dealParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const changeDealStageSchema = z.object({ stage: dealStageSchema, updatedAt: z.iso.datetime(), actorName: z.string().trim().min(1).max(100) }).strict();
export type ChangeDealStageInput = z.infer<typeof changeDealStageSchema>;
