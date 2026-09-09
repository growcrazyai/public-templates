import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const jobStatusSchema = z.enum(["assigned", "in-progress", "done"]);
export const jobSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{24}$/),
    site: z.string().min(1).max(160),
    address: z.string().min(1).max(240),
    windowStart: z.iso.datetime(),
    windowEnd: z.iso.datetime(),
    status: jobStatusSchema,
    assigneeId: z.string().regex(/^[a-f0-9]{24}$/),
    assigneeName: z.string().min(1).max(120),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export type Job = z.infer<typeof jobSchema>;

export const listJobsQuerySchema = z
  .object({
    scope: z.enum(["today", "upcoming", "all"]).default("all"),
  })
  .strict();
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
export const jobParamsSchema = z
  .object({ id: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
