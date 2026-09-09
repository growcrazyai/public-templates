import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import type { Contact, ListContactsQuery } from "./schema.js";

export type ContactsPage = { data: Contact[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface ContactRepository { list(query: ListContactsQuery): Promise<ContactsPage>; get(id: string): Promise<Contact | null> }

export function createMemoryContactRepository(initial: Contact[]): ContactRepository {
  const contacts = structuredClone(initial);
  return {
    async list(query) {
      const needle = query.q.toLocaleLowerCase();
      const filtered = contacts.filter((item) => (!needle || `${item.name} ${item.email} ${item.companyName}`.toLocaleLowerCase().includes(needle)) && (!query.companyId || item.companyId === query.companyId));
      const sorted = filtered.toSorted((a, b) => query.sort === "updated-desc" ? b.updatedAt.localeCompare(a.updatedAt) : (query.sort === "name-desc" ? -1 : 1) * a.name.localeCompare(b.name));
      return page(sorted, query.page);
    },
    async get(id) { return structuredClone(contacts.find((item) => item.id === id) ?? null); },
  };
}

type ContactDocument = Omit<Contact, "id">;
export function createMongoContactRepository(collection: Collection<ContactDocument>): ContactRepository {
  return {
    async list(query) {
      const filter: Filter<ContactDocument> = { ...(query.q ? { $text: { $search: query.q } } : {}), ...(query.companyId ? { companyId: query.companyId } : {}) };
      const sort = query.sort === "updated-desc" ? { updatedAt: -1 as const, _id: 1 as const } : { name: (query.sort === "name-desc" ? -1 : 1) as 1 | -1, _id: 1 as const };
      const [items, total] = await Promise.all([collection.find(filter).sort(sort).skip((query.page - 1) * 10).limit(10).toArray(), collection.countDocuments(filter)]);
      return { data: items.map(fromDocument), pageInfo: { page: query.page, pageSize: 10, total, hasNext: query.page * 10 < total } };
    },
    async get(id) { const item = await collection.findOne({ _id: new ObjectId(id) }); return item ? fromDocument(item) : null; },
  };
}
function fromDocument(item: WithId<ContactDocument>): Contact { return { ...item, id: item._id.toHexString() }; }
function page(items: Contact[], current: number): ContactsPage { const start = (current - 1) * 10; return { data: structuredClone(items.slice(start, start + 10)), pageInfo: { page: current, pageSize: 10, total: items.length, hasNext: start + 10 < items.length } }; }
