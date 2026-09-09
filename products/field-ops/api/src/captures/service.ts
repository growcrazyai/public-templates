import type { CaptureRepository, PhotoInput } from "./repository.js";
import type { CaptureFields } from "./schema.js";
import type { ChecklistRepository } from "../checklists/repository.js";
import { AppError } from "../errors/app-error.js";

export function createCaptureService(
  repository: CaptureRepository,
  checklists: ChecklistRepository,
) {
  return {
    async create(fields: CaptureFields, photo: PhotoInput) {
      const step = (await checklists.list(fields.jobId)).find(
        (item) => item.id === fields.stepId,
      );
      if (!step) throw AppError.stepNotFound();
      return repository.create(fields, photo);
    },
  };
}
export type CaptureService = ReturnType<typeof createCaptureService>;
