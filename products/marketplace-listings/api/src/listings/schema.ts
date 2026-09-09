import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const listingStatuses = ["draft", "active", "paused", "sold"] as const;
export const listingCategories = ["furniture", "lighting", "audio", "outdoors", "studio"] as const;
export const listingImageSchema = z.object({ path: z.string().startsWith("/listings/"), alt: z.string().min(8).max(180) }).strict();
export const listingSchema = z.object({
  id: z.string(), sellerId: z.string(), title: z.string(), description: z.string(),
  category: z.enum(listingCategories), priceCents: z.number().int().positive(),
  status: z.enum(listingStatuses), images: z.array(listingImageSchema).min(1).max(4),
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
}).strict();
export const listListingsQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  category: z.union([z.enum(listingCategories), z.literal("")]).default(""),
  minPrice: z.coerce.number().int().nonnegative().max(1_000_000).default(0),
  maxPrice: z.coerce.number().int().positive().max(1_000_000).default(1_000_000),
  status: z.union([z.enum(listingStatuses), z.literal("")]).default(""),
  sellerId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""),
  sort: z.enum(["newest", "price-asc", "price-desc"]).default("newest"),
  page: z.coerce.number().int().positive().default(1),
}).strict().refine((value) => value.minPrice <= value.maxPrice, { path: ["maxPrice"], message: "Maximum price must be at least the minimum" });
export const listingParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const updateListingSchema = listingSchema.pick({ title: true, description: true, category: true, priceCents: true, status: true, images: true }).extend({ updatedAt: z.string().datetime() }).strict();

export type Listing = z.infer<typeof listingSchema>;
export type ListListingsQuery = z.infer<typeof listListingsQuerySchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
