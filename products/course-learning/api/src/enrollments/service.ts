import type { EnrollmentRepository } from "./repository.js";
import type { CreateEnrollmentInput } from "./schema.js";
export function createEnrollmentService(repository: EnrollmentRepository) { return { list: (learnerId: string) => repository.list(learnerId), create: (input: CreateEnrollmentInput) => repository.create(input) }; }
export type EnrollmentService = ReturnType<typeof createEnrollmentService>;
