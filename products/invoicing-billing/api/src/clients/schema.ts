import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const clientSchema = z
  .object({
    id: z.string().length(24),
    name: z.string(),
    company: z.string(),
    email: z.email(),
    phone: z.string(),
    billingAddress: z.string(),
    currency: z.literal("USD"),
    createdAt: z.iso.datetime(),
  })
  .strict();
export const clientIdParamsSchema = z
  .object({ id: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export type Client = z.infer<typeof clientSchema>;
