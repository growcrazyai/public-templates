import { ObjectId, type Collection, type WithId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { Job } from "../jobs/schema.js";
import type { ChecklistStep, CompleteStepInput } from "./schema.js";

export interface ChecklistRepository {
  list(jobId: string): Promise<ChecklistStep[]>;
  complete(
    stepId: string,
    input: CompleteStepInput,
  ): Promise<ChecklistStep | null>;
}

export function createMemoryChecklistRepository(
  initial: ChecklistStep[],
  jobs: Job[],
): ChecklistRepository {
  const steps = structuredClone(initial);
  const assignments = new Map(jobs.map((job) => [job.id, job.assigneeId]));
  return {
    async list(jobId) {
      return structuredClone(
        steps
          .filter((step) => step.jobId === jobId)
          .toSorted((a, b) => a.position - b.position),
      );
    },
    async complete(stepId, input) {
      const step = steps.find((candidate) => candidate.id === stepId);
      if (!step) return null;
      if (assignments.get(step.jobId) !== input.assigneeId)
        throw AppError.jobReassigned();
      step.completedAt = input.completed ? "2026-09-03T12:00:00.000Z" : null;
      step.completedBy = input.completed ? input.assigneeId : null;
      step.value = input.value;
      step.syncState = "synced";
      return structuredClone(step);
    },
  };
}

type StepDocument = Omit<ChecklistStep, "id">;
type JobDocument = Omit<Job, "id">;
const fromDocument = (document: WithId<StepDocument>): ChecklistStep => ({
  ...document,
  id: document._id.toHexString(),
});

export function createMongoChecklistRepository(
  steps: Collection<StepDocument>,
  jobs: Collection<JobDocument>,
): ChecklistRepository {
  return {
    async list(jobId) {
      return (
        await steps.find({ jobId }).sort({ position: 1, _id: 1 }).toArray()
      ).map(fromDocument);
    },
    async complete(stepId, input) {
      const current = await steps.findOne({ _id: new ObjectId(stepId) });
      if (!current) return null;
      const job = await jobs.findOne({ _id: new ObjectId(current.jobId) });
      if (!job || job.assigneeId !== input.assigneeId)
        throw AppError.jobReassigned();
      const result = await steps.findOneAndUpdate(
        { _id: new ObjectId(stepId) },
        {
          $set: {
            completedAt: input.completed ? new Date().toISOString() : null,
            completedBy: input.completed ? input.assigneeId : null,
            value: input.value,
            syncState: "synced",
          },
        },
        { returnDocument: "after" },
      );
      return result ? fromDocument(result) : null;
    },
  };
}
