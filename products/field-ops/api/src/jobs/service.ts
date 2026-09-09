import { AppError } from "../errors/app-error.js";
import type { JobRepository } from "./repository.js";
import type { ListJobsQuery } from "./schema.js";

export function createJobService(repository: JobRepository) {
  return {
    list(query: ListJobsQuery) {
      return repository.list(query);
    },
    async get(id: string) {
      const job = await repository.get(id);
      if (!job) throw AppError.jobNotFound();
      return job;
    },
  };
}
export type JobService = ReturnType<typeof createJobService>;
