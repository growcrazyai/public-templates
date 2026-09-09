import { AppError } from "../errors/app-error.js";
import type { CompanyRepository } from "./repository.js";
import type { ListCompaniesQuery } from "./schema.js";

export function createCompanyService(repository: CompanyRepository) {
  return { list: (query: ListCompaniesQuery) => repository.list(query), async get(id: string) { const item = await repository.get(id); if (!item) throw new AppError(404, "COMPANY_NOT_FOUND", "Company not found."); return item; } };
}
export type CompanyService = ReturnType<typeof createCompanyService>;
