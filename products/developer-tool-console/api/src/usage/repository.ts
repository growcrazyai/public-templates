import type { Db } from "mongodb";

import { readConsole, type MemoryConsoleState } from "../keys/repository.js";
import type { ListUsageQuery, UsageRecord } from "./schema.js";

export interface UsageRepository {
  list(query: ListUsageQuery): Promise<UsageRecord[]>;
}
const select = (records: UsageRecord[], query: ListUsageQuery) =>
  records
    .filter((item) => !query.keyId || item.keyId === query.keyId)
    .toSorted(
      (a, b) =>
        a.date.localeCompare(b.date) || a.endpoint.localeCompare(b.endpoint),
    );
export function createMemoryUsageRepository(
  state: MemoryConsoleState,
): UsageRepository {
  return {
    async list(query) {
      return structuredClone(select(state.data.usage, query));
    },
  };
}
export function createMongoUsageRepository(database: Db): UsageRepository {
  return {
    async list(query) {
      return select((await readConsole(database)).usage, query);
    },
  };
}
