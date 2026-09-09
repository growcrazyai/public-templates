import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const checklistStepSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{24}$/),
    jobId: z.string().regex(/^[a-f0-9]{24}$/),
    position: z.number().int().min(1),
    title: z.string().min(1).max(180),
    kind: z.enum(["check", "value", "photo-slot"]),
    value: z.string().max(500).nullable(),
    completedAt: z.iso.datetime().nullable(),
    completedBy: z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .nullable(),
    syncState: z.enum(["synced", "pending", "failed"]),
  })
  .strict();
export type ChecklistStep = z.infer<typeof checklistStepSchema>;

export const jobChecklistParamsSchema = z
  .object({ jobId: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export const stepParamsSchema = z
  .object({ stepId: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export const completeStepSchema = z
  .object({
    completed: z.boolean(),
    value: z.string().trim().max(500).nullable().default(null),
    assigneeId: z.string().regex(/^[a-f0-9]{24}$/),
    queuedAt: z.iso.datetime(),
  })
  .strict();
export type CompleteStepInput = z.infer<typeof completeStepSchema>;
