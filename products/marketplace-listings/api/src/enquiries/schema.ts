import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const offerStatuses = ["pending", "accepted", "rejected"] as const;
export const enquirySchema = z.object({
  id: z.string(), listingId: z.string(), sellerId: z.string(), listingTitle: z.string(),
  buyerName: z.string(), buyerEmail: z.string().email(), message: z.string(),
  offerCents: z.number().int().positive(), status: z.enum(offerStatuses),
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
}).strict();
export const listEnquiriesQuerySchema = z.object({
  sellerId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""),
  status: z.union([z.enum(offerStatuses), z.literal("")]).default(""),
  page: z.coerce.number().int().positive().default(1),
}).strict();
export const createEnquirySchema = z.object({
  listingId: z.string().regex(/^[a-f0-9]{24}$/), buyerName: z.string().trim().min(2, "Enter your name").max(80),
  buyerEmail: z.string().trim().email("Enter a valid email"), message: z.string().trim().min(10, "Add a little more detail").max(600),
  offerCents: z.number().int().positive(),
}).strict();
export const enquiryParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const updateOfferStatusSchema = z.object({ status: z.enum(["accepted", "rejected"]), updatedAt: z.string().datetime() }).strict();

export type Enquiry = z.infer<typeof enquirySchema>;
export type ListEnquiriesQuery = z.infer<typeof listEnquiriesQuerySchema>;
export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateOfferStatusInput = z.infer<typeof updateOfferStatusSchema>;
