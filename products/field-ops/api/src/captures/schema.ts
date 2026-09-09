import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const captureSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{24}$/),
    jobId: z.string().regex(/^[a-f0-9]{24}$/),
    stepId: z.string().regex(/^[a-f0-9]{24}$/),
    userId: z.string().regex(/^[a-f0-9]{24}$/),
    note: z.string().max(1000),
    photo: z
      .object({
        fileName: z.string(),
        mimeType: z.enum(["image/jpeg", "image/png"]),
        size: z.number().int().max(5_000_000),
      })
      .strict(),
    createdAt: z.iso.datetime(),
  })
  .strict();
export type Capture = z.infer<typeof captureSchema>;
export const captureFieldsSchema = captureSchema.pick({
  jobId: true,
  stepId: true,
  userId: true,
  note: true,
});
export type CaptureFields = z.infer<typeof captureFieldsSchema>;
