import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import type { Activity, CreateActivityInput, ListActivitiesQuery } from "./schema.js";

export type ActivitiesPage = { data: Activity[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface ActivityRepository { list(query: ListActivitiesQuery): Promise<ActivitiesPage>; create(input: CreateActivityInput): Promise<Activity> }

export function createMemoryActivityRepository(initial: Activity[]): ActivityRepository {
  const activities = structuredClone(initial);
  return {
    async list(query) {
      const filtered = activities.filter((item) => (!query.recordType || item.recordType === query.recordType) && (!query.recordId || item.recordId === query.recordId) && (!query.kind || item.kind === query.kind));
      const sorted = filtered.toSorted((a, b) => (query.sort === "occurred-asc" ? 1 : -1) * a.occurredAt.localeCompare(b.occurredAt));
      return page(sorted, query.page);
    },
    async create(input) { const item = { ...input, id: new ObjectId().toHexString() }; activities.push(item); return structuredClone(item); },
  };
}

type ActivityDocument = Omit<Activity, "id">;
export function createMongoActivityRepository(collection: Collection<ActivityDocument>): ActivityRepository {
  return {
    async list(query) {
      const filter: Filter<ActivityDocument> = { ...(query.recordType ? { recordType: query.recordType } : {}), ...(query.recordId ? { recordId: query.recordId } : {}), ...(query.kind ? { kind: query.kind } : {}) };
      const [items, total] = await Promise.all([collection.find(filter).sort({ occurredAt: query.sort === "occurred-asc" ? 1 : -1, _id: 1 }).skip((query.page - 1) * 10).limit(10).toArray(), collection.countDocuments(filter)]);
      return { data: items.map(fromDocument), pageInfo: { page: query.page, pageSize: 10, total, hasNext: query.page * 10 < total } };
    },
    async create(input) { const result = await collection.insertOne(input); return { ...input, id: result.insertedId.toHexString() }; },
  };
}
function fromDocument(item: WithId<ActivityDocument>): Activity { return { ...item, id: item._id.toHexString() }; }
function page(items: Activity[], current: number): ActivitiesPage { const start = (current - 1) * 10; return { data: structuredClone(items.slice(start, start + 10)), pageInfo: { page: current, pageSize: 10, total: items.length, hasNext: start + 10 < items.length } }; }
