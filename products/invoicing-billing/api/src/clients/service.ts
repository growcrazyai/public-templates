import { AppError } from "../errors/app-error.js";
import type { ClientRepository } from "./repository.js";
export function createClientService(repository: ClientRepository) {
  return {
    async list() {
      const data = await repository.list();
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
    async get(id: string) {
      const value = await repository.get(id);
      if (!value)
        throw new AppError(404, "CLIENT_NOT_FOUND", "Client not found.");
      return value;
    },
  };
}
export type ClientService = ReturnType<typeof createClientService>;
