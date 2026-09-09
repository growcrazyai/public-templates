import type { ProgressRepository } from "./repository.js";
import type { CompleteLessonInput } from "./schema.js";
export function createProgressService(repository: ProgressRepository) { return { list: (learnerId: string, courseId: string) => repository.list(learnerId, courseId), complete: (input: CompleteLessonInput) => repository.complete(input) }; }
export type ProgressService = ReturnType<typeof createProgressService>;
