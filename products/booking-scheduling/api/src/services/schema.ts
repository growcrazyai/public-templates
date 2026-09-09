import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const bookingServiceSchema = z.object({ id: z.string().length(24), slug: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(120), description: z.string().min(1).max(500), durationMinutes: z.number().int().min(15).max(240), bufferMinutes: z.number().int().min(0).max(120), timezone: z.string().min(1), active: z.boolean() }).strict();
export type BookingService = z.infer<typeof bookingServiceSchema>;
export const serviceParamsSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/) }).strict();
