import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const usageRecordSchema = z
  .object({
    id: z.string(),
    keyId: z.string().length(24),
    date: z.iso.date(),
    endpoint: z.string(),
    method: z.enum(["GET", "POST"]),
    requestCount: z.number().int().nonnegative(),
  })
  .strict();
export const listUsageQuerySchema = z
  .object({
    keyId: z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .optional(),
  })
  .strict();

export type UsageRecord = z.infer<typeof usageRecordSchema>;
export type ListUsageQuery = z.infer<typeof listUsageQuerySchema>;
