import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import type { Job, ListJobsQuery } from "./schema.js";

export interface JobRepository {
  list(query: ListJobsQuery): Promise<Job[]>;
  get(id: string): Promise<Job | null>;
}

const TODAY_END = "2026-09-03T23:59:59.999Z";
const TODAY_START = "2026-09-03T00:00:00.000Z";
const scopeMatches = (job: Job, scope: ListJobsQuery["scope"]) =>
  scope === "all" ||
  (scope === "today"
    ? job.windowStart >= TODAY_START && job.windowStart <= TODAY_END
    : job.windowStart > TODAY_END);

export function createMemoryJobRepository(initial: Job[]): JobRepository {
  const jobs = structuredClone(initial);
  return {
    async list(query) {
      return structuredClone(
        jobs
          .filter((job) => scopeMatches(job, query.scope))
          .toSorted((a, b) => a.windowStart.localeCompare(b.windowStart)),
      );
    },
    async get(id) {
      return structuredClone(jobs.find((job) => job.id === id) ?? null);
    },
  };
}

type JobDocument = Omit<Job, "id">;
const fromDocument = (document: WithId<JobDocument>): Job => ({
  ...document,
  id: document._id.toHexString(),
});

export function createMongoJobRepository(
  collection: Collection<JobDocument>,
): JobRepository {
  return {
    async list(query) {
      const filter: Filter<JobDocument> =
        query.scope === "all"
          ? {}
          : query.scope === "today"
            ? { windowStart: { $gte: TODAY_START, $lte: TODAY_END } }
            : { windowStart: { $gt: TODAY_END } };
      return (
        await collection.find(filter).sort({ windowStart: 1, _id: 1 }).toArray()
      ).map(fromDocument);
    },
    async get(id) {
      const document = await collection.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument(document) : null;
    },
  };
}
