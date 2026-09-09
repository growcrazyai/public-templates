import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const sellerSchema = z.object({
  id: z.string(),
  name: z.string(),
  handle: z.string(),
  bio: z.string(),
  location: z.string(),
  imagePath: z.string(),
  ratingAverage: z.number().min(0).max(5),
  ratingCount: z.number().int().nonnegative(),
  joinedAt: z.string().datetime(),
}).strict();

export const sellerParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export type Seller = z.infer<typeof sellerSchema>;
