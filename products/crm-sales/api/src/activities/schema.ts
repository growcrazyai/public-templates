import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const recordTypeSchema = z.enum(["contact", "company", "deal"]);
export const activityKindSchema = z.enum(["call", "email", "note"]);
export const activitySchema = z.object({
  id: z.string().length(24), recordType: recordTypeSchema, recordId: z.string().length(24), kind: activityKindSchema,
  summary: z.string().min(1).max(500), actorName: z.string().min(1).max(100), occurredAt: z.iso.datetime(),
}).strict();
export type Activity = z.infer<typeof activitySchema>;
export const createActivitySchema = z.object({
  recordType: recordTypeSchema, recordId: z.string().length(24), kind: activityKindSchema,
  summary: z.string().trim().min(5, "Describe the follow-up").max(500), actorName: z.string().trim().min(1).max(100),
}).strict();
export type NewActivityInput = z.infer<typeof createActivitySchema>;

export const listActivitiesQuerySchema = z.object({
  recordType: recordTypeSchema.optional(), recordId: z.string().length(24).optional(), kind: activityKindSchema.optional(),
  sort: z.enum(["occurred-desc", "occurred-asc"]).default("occurred-desc"), page: z.coerce.number().int().min(1).default(1),
}).strict();
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type CreateActivityInput = Omit<Activity, "id">;
