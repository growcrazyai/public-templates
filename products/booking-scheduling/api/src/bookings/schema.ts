import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const bookingStatusSchema = z.enum(["pending", "confirmed", "cancelled", "completed"]);
export const bookingSchema = z.object({ id: z.string().length(24), serviceId: z.string().length(24), serviceSlug: z.string(), serviceName: z.string(), customerName: z.string().min(1).max(100), customerEmail: z.email(), notes: z.string().max(1000).optional(), status: bookingStatusSchema, startAt: z.iso.datetime(), endAt: z.iso.datetime(), reminderDueAt: z.iso.datetime(), reminderSentAt: z.iso.datetime().optional(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime() }).strict();
export type Booking = z.infer<typeof bookingSchema>; export type BookingStatus = z.infer<typeof bookingStatusSchema>;
export const createBookingSchema = z.object({ serviceSlug: z.string().regex(/^[a-z0-9-]+$/), startAt: z.iso.datetime(), customerName: z.string().trim().min(2, "Enter your name").max(100), customerEmail: z.email("Enter a valid email"), notes: z.string().trim().max(1000).optional() }).strict();
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export const listBookingsQuerySchema = z.object({ q: z.string().trim().max(120).default(""), status: bookingStatusSchema.optional(), date: z.iso.date().optional(), sort: z.enum(["start-asc", "start-desc", "updated-desc"]).default("start-asc"), page: z.coerce.number().int().min(1).default(1) }).strict();
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export const bookingParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const updateBookingStatusSchema = z.object({ status: bookingStatusSchema, updatedAt: z.iso.datetime() }).strict();
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
export const dueRemindersQuerySchema = z.object({ at: z.iso.datetime() }).strict();
