import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const enrollmentSchema = z.object({ id: z.string(), courseId: z.string(), learnerId: z.string(), enrolledAt: z.iso.datetime() }).strict();
export const listEnrollmentsQuerySchema = z.object({ learnerId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default("") }).strict();
export const createEnrollmentSchema = z.object({ courseId: z.string().regex(/^[a-f0-9]{24}$/), learnerId: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export type Enrollment = z.infer<typeof enrollmentSchema>;
export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
