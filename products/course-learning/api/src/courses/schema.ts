import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const lessonSchema = z.object({ id: z.string(), slug: z.string(), title: z.string(), summary: z.string(), body: z.string(), durationMinutes: z.number().int().positive() }).strict();
export const moduleSchema = z.object({ id: z.string(), title: z.string(), lessons: z.array(lessonSchema).min(1) }).strict();
export const courseSchema = z.object({ id: z.string(), slug: z.string(), title: z.string(), summary: z.string(), level: z.enum(["beginner", "intermediate", "advanced"]), durationMinutes: z.number().int().positive(), published: z.boolean(), modules: z.array(moduleSchema).min(1), updatedAt: z.iso.datetime() }).strict();
export const learnerSchema = z.object({ id: z.string(), name: z.string(), email: z.email(), initials: z.string(), color: z.string() }).strict();
export const courseSlugParamsSchema = z.object({ slug: z.string().min(1) }).strict();
export const courseIdParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const updateCourseSchema = z.object({ title: z.string().trim().min(3).max(120), summary: z.string().trim().min(20).max(500), modules: z.array(moduleSchema).min(1), updatedAt: z.iso.datetime() }).strict();
export type Lesson = z.infer<typeof lessonSchema>;
export type CourseModule = z.infer<typeof moduleSchema>;
export type Course = z.infer<typeof courseSchema>;
export type Learner = z.infer<typeof learnerSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
