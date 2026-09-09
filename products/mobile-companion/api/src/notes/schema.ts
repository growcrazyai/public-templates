import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const noteSchema = z
  .object({
    id: z.string().length(24),
    title: z.string().min(1).max(120),
    body: z.string().max(10_000),
    pinned: z.boolean(),
    status: z.enum(["todo", "in-progress", "done"]),
    priority: z.enum(["low", "medium", "high"]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();

export type Note = z.infer<typeof noteSchema>;

export const noteSortSchema = z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]);

export const listNotesQuerySchema = z
  .object({
    q: z.string().trim().max(120).default(""),
    sort: noteSortSchema.default("updated-desc"),
    page: z.coerce.number().int().min(1).default(1),
  })
  .strict();

export type ListNotesQuery = z.infer<typeof listNotesQuerySchema>;

export const createNoteSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title").max(120),
    body: z.string().max(10_000).default(""),
    pinned: z.boolean().default(false),
    status: z.enum(["todo", "in-progress", "done"]).default("todo"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
  })
  .strict();

export const updateNoteSchema = createNoteSchema
  .partial()
  .extend({ updatedAt: z.iso.datetime() })
  .strict();

export const noteParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
