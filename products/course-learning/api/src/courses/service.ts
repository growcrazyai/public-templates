import { AppError } from "../errors/app-error.js";
import type { CourseRepository } from "./repository.js";
import type { UpdateCourseInput } from "./schema.js";
export function createCourseService(repository: CourseRepository) { return { list: () => repository.list(), learners: () => repository.learners(), async get(slug: string) { const course = await repository.getBySlug(slug); if (!course) throw new AppError(404, "COURSE_NOT_FOUND", "Course not found."); return course; }, async update(id: string, input: UpdateCourseInput) { const course = await repository.update(id, input); if (!course) throw new AppError(404, "COURSE_NOT_FOUND", "Course not found."); return course; } }; }
export type CourseService = ReturnType<typeof createCourseService>;
