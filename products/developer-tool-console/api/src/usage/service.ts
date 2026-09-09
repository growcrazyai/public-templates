import type { UsageRepository } from "./repository.js";
import type { ListUsageQuery } from "./schema.js";

export function createUsageService(repository: UsageRepository) {
  return {
    async list(query: ListUsageQuery) {
      const data = await repository.list(query);
      return {
        data,
        pageInfo: {
          page: 1,
          pageSize: data.length,
          total: data.length,
          hasNext: false,
        },
      };
    },
  };
}
export type UsageService = ReturnType<typeof createUsageService>;
