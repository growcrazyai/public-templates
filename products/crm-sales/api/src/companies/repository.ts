import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import type { Company, ListCompaniesQuery } from "./schema.js";

export type CompaniesPage = { data: Company[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface CompanyRepository { list(query: ListCompaniesQuery): Promise<CompaniesPage>; get(id: string): Promise<Company | null> }

export function createMemoryCompanyRepository(initial: Company[]): CompanyRepository {
  const companies = structuredClone(initial);
  return {
    async list(query) {
      const needle = query.q.toLocaleLowerCase();
      const filtered = companies.filter((item) => (!needle || `${item.name} ${item.domain} ${item.industry}`.toLocaleLowerCase().includes(needle)) && (!query.industry || item.industry === query.industry));
      const sorted = filtered.toSorted((a, b) => query.sort === "updated-desc" ? b.updatedAt.localeCompare(a.updatedAt) : (query.sort === "name-desc" ? -1 : 1) * a.name.localeCompare(b.name));
      return page(sorted, query.page);
    },
    async get(id) { return structuredClone(companies.find((item) => item.id === id) ?? null); },
  };
}

type CompanyDocument = Omit<Company, "id">;
export function createMongoCompanyRepository(collection: Collection<CompanyDocument>): CompanyRepository {
  return {
    async list(query) {
      const filter: Filter<CompanyDocument> = { ...(query.q ? { $text: { $search: query.q } } : {}), ...(query.industry ? { industry: query.industry } : {}) };
      const sort = query.sort === "updated-desc" ? { updatedAt: -1 as const, _id: 1 as const } : { name: (query.sort === "name-desc" ? -1 : 1) as 1 | -1, _id: 1 as const };
      const [items, total] = await Promise.all([collection.find(filter).sort(sort).skip((query.page - 1) * 10).limit(10).toArray(), collection.countDocuments(filter)]);
      return { data: items.map(fromDocument), pageInfo: { page: query.page, pageSize: 10, total, hasNext: query.page * 10 < total } };
    },
    async get(id) { const item = await collection.findOne({ _id: new ObjectId(id) }); return item ? fromDocument(item) : null; },
  };
}
function fromDocument(item: WithId<CompanyDocument>): Company { return { ...item, id: item._id.toHexString() }; }
function page(items: Company[], current: number): CompaniesPage { const start = (current - 1) * 10; return { data: structuredClone(items.slice(start, start + 10)), pageInfo: { page: current, pageSize: 10, total: items.length, hasNext: start + 10 < items.length } }; }
