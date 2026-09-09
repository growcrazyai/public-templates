import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const personSchema = z.object({ id: z.string(), name: z.string(), email: z.string().email(), initials: z.string(), color: z.string() }).strict();
export const projectSchema = z.object({ id: z.string(), name: z.string(), description: z.string(), color: z.string(), taskCount: z.number().int().nonnegative(), doneCount: z.number().int().nonnegative(), createdAt: z.iso.datetime() }).strict();
export const projectParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export type Person = z.infer<typeof personSchema>;
export type Project = z.infer<typeof projectSchema>;
