import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const apiScopeSchema = z.enum([
  "profile:read",
  "events:read",
  "projects:read",
  "usage:read",
]);
export const apiKeySchema = z
  .object({
    id: z.string().length(24),
    name: z.string(),
    prefix: z.string(),
    scopes: z.array(apiScopeSchema).min(1),
    status: z.enum(["active", "revoked"]),
    createdAt: z.iso.datetime(),
    lastUsedAt: z.iso.datetime().nullable(),
    rotatedAt: z.iso.datetime().nullable(),
    revokedAt: z.iso.datetime().nullable(),
  })
  .strict();
export const createApiKeySchema = z
  .object({
    name: z.string().trim().min(3, "Use at least 3 characters").max(80),
    scopes: z.array(apiScopeSchema).min(1, "Choose at least one scope"),
  })
  .strict();
export const apiKeyIdParamsSchema = z
  .object({ id: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export const revealedApiKeySchema = z
  .object({ key: apiKeySchema, secret: z.string() })
  .strict();
export const guardedProfileSchema = z
  .object({ accountId: z.string(), plan: z.string(), keyId: z.string() })
  .strict();

export type ApiKey = z.infer<typeof apiKeySchema>;
export type ApiScope = z.infer<typeof apiScopeSchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
export type RevealedApiKey = z.infer<typeof revealedApiKeySchema>;
