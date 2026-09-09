import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const commentSchema = z.object({ id: z.string(), taskId: z.string(), authorId: z.string(), body: z.string(), createdAt: z.iso.datetime() }).strict();
export const listCommentsQuerySchema = z.object({ taskId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""), page: z.coerce.number().int().positive().default(1) }).strict();
export const createCommentSchema = z.object({ taskId: z.string().regex(/^[a-f0-9]{24}$/), authorId: z.string().regex(/^[a-f0-9]{24}$/), body: z.string().trim().min(4, "Write a comment").max(1200) }).strict();
export type Comment = z.infer<typeof commentSchema>;
export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
