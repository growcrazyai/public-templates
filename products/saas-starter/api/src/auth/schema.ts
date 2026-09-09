import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const accountStateSchema = z.enum([
  "verified",
  "unverified",
  "disabled",
]);

export const userSchema = z
  .object({
    id: z.string().length(24),
    name: z.string().min(1).max(80),
    email: z.string().email(),
    state: accountStateSchema,
    activeOrganizationId: z.string().length(24).nullable(),
    createdAt: z.iso.datetime(),
  })
  .strict();

export const publicSessionSchema = z
  .object({
    id: z.string().length(24),
    expiresAt: z.iso.datetime(),
    current: z.boolean(),
  })
  .strict();

export const signInSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1).max(200),
  })
  .strict();
export const registrationSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(12).max(200),
  })
  .strict();
export const emailSchema = z
  .object({ email: z.string().trim().toLowerCase().email() })
  .strict();
export const tokenSchema = z
  .object({ token: z.string().min(8).max(300) })
  .strict();
export const resetPasswordSchema = tokenSchema
  .extend({ password: z.string().min(12).max(200) })
  .strict();
export const profileSchema = z
  .object({ name: z.string().trim().min(1).max(80) })
  .strict();
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(200),
    password: z.string().min(12).max(200),
  })
  .strict();
export const sessionParamsSchema = z
  .object({ id: z.string().length(24) })
  .strict();

export type User = z.infer<typeof userSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;
