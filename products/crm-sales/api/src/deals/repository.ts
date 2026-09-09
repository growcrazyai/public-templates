import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { ChangeDealStageInput, Deal, DealStage, ListDealsQuery } from "./schema.js";

export type DealsPage = { data: Deal[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface DealRepository { list(query: ListDealsQuery): Promise<DealsPage>; get(id: string): Promise<Deal | null>; changeStage(id: string, input: ChangeDealStageInput): Promise<Deal | null> }

export function createMemoryDealRepository(initial: Deal[]): DealRepository {
  const deals = structuredClone(initial);
  let sequence = 0;
  return {
    async list(query) { const filtered = filter(deals, query); return page(sort(filtered, query), query.page); },
    async get(id) { return structuredClone(deals.find((item) => item.id === id) ?? null); },
    async changeStage(id, input) {
      const index = deals.findIndex((item) => item.id === id); const current = deals[index];
      if (!current) return null; if (current.updatedAt !== input.updatedAt) throw conflict();
      const updated = { ...current, stage: input.stage, updatedAt: new Date(Date.UTC(2026, 8, 3, 14, 0, sequence++)).toISOString() };
      deals[index] = updated; return structuredClone(updated);
    },
  };
}

type DealDocument = Omit<Deal, "id">;
export function createMongoDealRepository(collection: Collection<DealDocument>): DealRepository {
  return {
    async list(query) {
      const mongoFilter: Filter<DealDocument> = { ...(query.q ? { $text: { $search: query.q } } : {}), ...(query.stage ? { stage: query.stage } : {}), ...(query.companyId ? { companyId: query.companyId } : {}) };
      const mongoSort = query.sort === "updated-desc" ? { updatedAt: -1 as const, _id: 1 as const } : query.sort === "close-asc" ? { expectedClose: 1 as const, _id: 1 as const } : { value: (query.sort === "value-asc" ? 1 : -1) as 1 | -1, _id: 1 as const };
      const [items, total] = await Promise.all([collection.find(mongoFilter).sort(mongoSort).skip((query.page - 1) * 20).limit(20).toArray(), collection.countDocuments(mongoFilter)]);
      return { data: items.map(fromDocument), pageInfo: { page: query.page, pageSize: 20, total, hasNext: query.page * 20 < total } };
    },
    async get(id) { const item = await collection.findOne({ _id: new ObjectId(id) }); return item ? fromDocument(item) : null; },
    async changeStage(id, input) {
      const item = await collection.findOneAndUpdate({ _id: new ObjectId(id), updatedAt: input.updatedAt }, { $set: { stage: input.stage, updatedAt: new Date().toISOString() } }, { returnDocument: "after" });
      if (item) return fromDocument(item); if (await collection.countDocuments({ _id: new ObjectId(id) })) throw conflict(); return null;
    },
  };
}
function filter(items: Deal[], query: ListDealsQuery) { const needle = query.q.toLocaleLowerCase(); return items.filter((item) => (!needle || `${item.name} ${item.companyName} ${item.contactName}`.toLocaleLowerCase().includes(needle)) && (!query.stage || item.stage === query.stage) && (!query.companyId || item.companyId === query.companyId)); }
function sort(items: Deal[], query: ListDealsQuery) { return items.toSorted((a, b) => query.sort === "updated-desc" ? b.updatedAt.localeCompare(a.updatedAt) : query.sort === "close-asc" ? a.expectedClose.localeCompare(b.expectedClose) : (query.sort === "value-asc" ? 1 : -1) * (a.value - b.value)); }
function page(items: Deal[], current: number): DealsPage { const start = (current - 1) * 20; return { data: structuredClone(items.slice(start, start + 20)), pageInfo: { page: current, pageSize: 20, total: items.length, hasNext: start + 20 < items.length } }; }
function fromDocument(item: WithId<DealDocument>): Deal { return { ...item, id: item._id.toHexString() }; }
export function conflict() { return new AppError(409, "DEAL_CONFLICT", "This deal changed after you opened it. Load the current stage and try again."); }
export const allowedNext: Record<DealStage, DealStage[]> = { lead: ["qualified"], qualified: ["proposal"], proposal: ["won", "lost"], won: [], lost: [] };
