import type { ActivityRepository } from "./repository.js";
import type { ListActivitiesQuery, NewActivityInput } from "./schema.js";

export function createActivityService(repository: ActivityRepository) { return { list: (query: ListActivitiesQuery) => repository.list(query), create: (input: NewActivityInput) => repository.create({ ...input, occurredAt: new Date().toISOString() }) }; }
export type ActivityService = ReturnType<typeof createActivityService>;
