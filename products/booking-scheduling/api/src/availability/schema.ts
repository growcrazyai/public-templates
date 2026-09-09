import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const availabilityRuleSchema = z.object({ id: z.string().length(24), dayOfWeek: z.number().int().min(0).max(6), startTime: time, endTime: time, enabled: z.boolean() }).strict();
export const availabilityExceptionSchema = z.object({ id: z.string().length(24), date: z.iso.date(), closed: z.boolean(), startTime: time.optional(), endTime: time.optional() }).strict();
export const slotSchema = z.object({ startAt: z.iso.datetime(), endAt: z.iso.datetime() }).strict();
export type AvailabilityRule = z.infer<typeof availabilityRuleSchema>; export type AvailabilityException = z.infer<typeof availabilityExceptionSchema>; export type Slot = z.infer<typeof slotSchema>;
export const slotsQuerySchema = z.object({ service: z.string().regex(/^[a-z0-9-]+$/), date: z.iso.date() }).strict();
export const replaceAvailabilitySchema = z.object({ rules: z.array(availabilityRuleSchema).min(1), exceptions: z.array(availabilityExceptionSchema) }).strict();
export type ReplaceAvailabilityInput = z.infer<typeof replaceAvailabilitySchema>;
