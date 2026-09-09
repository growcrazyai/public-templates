import { AppError } from "../errors/app-error.js";
import type { KeyRepository } from "./repository.js";
import type { CreateApiKeyInput } from "./schema.js";

export function createKeyService(repository: KeyRepository) {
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
    create(input: CreateApiKeyInput) {
      return repository.create(input);
    },
    async rotate(id: string) {
      const value = await repository.rotate(id);
      if (!value)
        throw new AppError(404, "API_KEY_NOT_FOUND", "API key not found.");
      return value;
    },
    async revoke(id: string) {
      const value = await repository.revoke(id);
      if (!value)
        throw new AppError(404, "API_KEY_NOT_FOUND", "API key not found.");
      return value;
    },
  };
}
export type KeyService = ReturnType<typeof createKeyService>;
