import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const progressRecordSchema = z.object({ enrollmentId: z.string(), completedLessonIds: z.array(z.string()), updatedAt: z.iso.datetime(), completedAt: z.iso.datetime().optional() }).strict();
export const courseProgressSchema = progressRecordSchema.extend({ learnerId: z.string(), courseId: z.string(), completedCount: z.number().int().nonnegative(), totalLessons: z.number().int().positive(), percent: z.number().int().min(0).max(100) }).strict();
export const listProgressQuerySchema = z.object({ learnerId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""), courseId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default("") }).strict();
export const completeLessonSchema = z.object({ enrollmentId: z.string().regex(/^[a-f0-9]{24}$/), lessonId: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export type ProgressRecord = z.infer<typeof progressRecordSchema>;
export type CourseProgress = z.infer<typeof courseProgressSchema>;
export type CompleteLessonInput = z.infer<typeof completeLessonSchema>;
