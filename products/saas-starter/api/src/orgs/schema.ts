import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const organizationRoleSchema = z.enum([
  "owner",
  "admin",
  "member",
  "viewer",
]);
export const organizationSchema = z
  .object({
    id: z.string().length(24),
    name: z.string().min(1).max(80),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    createdAt: z.iso.datetime(),
  })
  .strict();
export const membershipSchema = z
  .object({
    organizationId: z.string().length(24),
    userId: z.string().length(24),
    role: organizationRoleSchema,
  })
  .strict();
export const organizationMembershipSchema = z
  .object({ organization: organizationSchema, membership: membershipSchema })
  .strict();
export const invitationSchema = z
  .object({
    id: z.string().length(24),
    organizationId: z.string().length(24),
    email: z.string().email(),
    role: organizationRoleSchema,
    status: z.literal("pending"),
    createdAt: z.iso.datetime(),
  })
  .strict();
export const createOrganizationSchema = z
  .object({ name: z.string().trim().min(2).max(80) })
  .strict();
export const organizationParamsSchema = z
  .object({ id: z.string().length(24) })
  .strict();
export const inviteSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    role: organizationRoleSchema.exclude(["owner"]),
  })
  .strict();

export type Organization = z.infer<typeof organizationSchema>;
export type Membership = z.infer<typeof membershipSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type OrganizationRole = z.infer<typeof organizationRoleSchema>;
