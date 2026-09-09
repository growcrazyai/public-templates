import { AppError } from "../errors/app-error.js";
import type { ChecklistRepository } from "./repository.js";
import type { CompleteStepInput } from "./schema.js";

export function createChecklistService(repository: ChecklistRepository) {
  return {
    list(jobId: string) {
      return repository.list(jobId);
    },
    async complete(stepId: string, input: CompleteStepInput) {
      const step = await repository.complete(stepId, input);
      if (!step) throw AppError.stepNotFound();
      return step;
    },
  };
}
export type ChecklistService = ReturnType<typeof createChecklistService>;
