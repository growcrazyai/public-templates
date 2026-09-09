import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const liveUserSchema = z.object({ id: z.string().length(24), name: z.string(), initials: z.string().max(3), color: z.string() }).strict();
export const membershipSchema = z.object({ userId: z.string().length(24), permission: z.enum(["viewer", "editor"]), status: z.enum(["active", "revoked"]) }).strict();
export const projectSchema = z.object({ id: z.string().length(24), name: z.string(), description: z.string(), memberships: z.array(membershipSchema), createdAt: z.iso.datetime() }).strict();
export const sharedNoteSchema = z.object({ id: z.string().length(24), projectId: z.string().length(24), title: z.string(), content: z.string(), revision: z.number().int().min(1), updatedBy: z.string().length(24), updatedAt: z.iso.datetime() }).strict();
export const liveIdParamsSchema = z.object({ projectId: z.string().length(24) }).strict();
export const liveNoteParamsSchema = z.object({ noteId: z.string().length(24) }).strict();
export const revokeParamsSchema = z.object({ projectId: z.string().length(24), userId: z.string().length(24) }).strict();
export const channelTokenSchema = z.object({ projectId: z.string().length(24), noteId: z.string().length(24) }).strict();

export type LiveUser = z.infer<typeof liveUserSchema>;
export type Membership = z.infer<typeof membershipSchema>;
export type Project = z.infer<typeof projectSchema>;
export type SharedNote = z.infer<typeof sharedNoteSchema>;
export type Permission = Membership["permission"];
