import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type {
  Approver,
  AuditEntry,
  CreateRequestInput,
  InternalRequest,
  ListRequestsQuery,
  RequestStatus,
  TransitionAction,
  TransitionRequestInput,
} from "./schema.js";

export type RequestsPage = {
  data: InternalRequest[];
  pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean };
};

type TransitionEvent = TransitionRequestInput & { action: TransitionAction };

export interface RequestRepository {
  list(query: ListRequestsQuery): Promise<RequestsPage>;
  get(id: string): Promise<InternalRequest | null>;
  create(input: CreateRequestInput, approver: Approver): Promise<InternalRequest>;
  transition(id: string, expected: RequestStatus, next: RequestStatus, event: TransitionEvent): Promise<InternalRequest | null>;
}

function sortRequests(items: InternalRequest[], sort: ListRequestsQuery["sort"]) {
  return items.toSorted((left, right) => {
    if (sort.startsWith("title")) {
      const value = left.title.localeCompare(right.title);
      return sort.endsWith("asc") ? value : -value;
    }
    const value = left.updatedAt.localeCompare(right.updatedAt);
    return sort.endsWith("asc") ? value : -value;
  });
}

function matches(item: InternalRequest, query: ListRequestsQuery) {
  const needle = query.q.toLocaleLowerCase();
  return (!needle || `${item.title}\n${item.description}\n${item.requesterName}`.toLocaleLowerCase().includes(needle))
    && (!query.status || item.status === query.status)
    && (!query.type || item.type === query.type)
    && (!query.approverId || item.approver.id === query.approverId);
}

export function createMemoryRequestRepository(initial: InternalRequest[]): RequestRepository {
  let items = structuredClone(initial);
  let sequence = 0;
  const timestamp = () => new Date(Date.UTC(2026, 8, 3, 12, 0, sequence++)).toISOString();

  return {
    async list(query) {
      const filtered = sortRequests(items.filter((item) => matches(item, query)), query.sort);
      const pageSize = 10;
      const start = (query.page - 1) * pageSize;
      return { data: structuredClone(filtered.slice(start, start + pageSize)), pageInfo: { page: query.page, pageSize, total: filtered.length, hasNext: start + pageSize < filtered.length } };
    },
    async get(id) {
      return structuredClone(items.find((item) => item.id === id) ?? null);
    },
    async create(input, approver) {
      const now = timestamp();
      const item: InternalRequest = {
        id: new ObjectId().toHexString(),
        title: input.title,
        type: input.type,
        description: input.description,
        requesterName: input.requesterName,
        costCenter: input.costCenter,
        ...(input.amount === undefined ? {} : { amount: input.amount }),
        approver,
        status: "draft",
        auditTrail: [{ id: new ObjectId().toHexString(), action: "created", actorId: `requester-${input.requesterName.toLocaleLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`, actorName: input.requesterName, fromStatus: null, toStatus: "draft", occurredAt: now }],
        createdAt: now,
        updatedAt: now,
      };
      items.push(item);
      return structuredClone(item);
    },
    async transition(id, expected, next, event) {
      const index = items.findIndex((item) => item.id === id);
      const current = items[index];
      if (!current) return null;
      if (current.status !== expected) throw transitionConflict(current.status);
      const now = timestamp();
      const entry = auditEntry(expected, next, event, now);
      const updated = { ...current, status: next, updatedAt: now, auditTrail: [...current.auditTrail, entry] };
      items[index] = updated;
      return structuredClone(updated);
    },
  };
}

type RequestDocument = Omit<InternalRequest, "id">;

function fromDocument(document: WithId<RequestDocument>): InternalRequest {
  return { ...document, id: document._id.toHexString() };
}

export function createMongoRequestRepository(collection: Collection<RequestDocument>): RequestRepository {
  return {
    async list(query) {
      const filter: Filter<RequestDocument> = {
        ...(query.q ? { $text: { $search: query.q } } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.approverId ? { "approver.id": query.approverId } : {}),
      };
      const direction = query.sort.endsWith("asc") ? 1 : -1;
      const sort = query.sort.startsWith("title") ? { title: direction as 1 | -1, _id: 1 as const } : { updatedAt: direction as 1 | -1, _id: 1 as const };
      const pageSize = 10;
      const [documents, total] = await Promise.all([
        collection.find(filter).sort(sort).skip((query.page - 1) * pageSize).limit(pageSize).toArray(),
        collection.countDocuments(filter),
      ]);
      return { data: documents.map(fromDocument), pageInfo: { page: query.page, pageSize, total, hasNext: query.page * pageSize < total } };
    },
    async get(id) {
      const document = await collection.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument(document) : null;
    },
    async create(input, approver) {
      const now = new Date().toISOString();
      const document: RequestDocument = {
        title: input.title,
        type: input.type,
        description: input.description,
        requesterName: input.requesterName,
        costCenter: input.costCenter,
        ...(input.amount === undefined ? {} : { amount: input.amount }),
        approver,
        status: "draft",
        auditTrail: [{ id: new ObjectId().toHexString(), action: "created", actorId: `requester-${input.requesterName.toLocaleLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`, actorName: input.requesterName, fromStatus: null, toStatus: "draft", occurredAt: now }],
        createdAt: now,
        updatedAt: now,
      };
      const result = await collection.insertOne(document);
      return { ...document, id: result.insertedId.toHexString() };
    },
    async transition(id, expected, next, event) {
      const now = new Date().toISOString();
      const entry = auditEntry(expected, next, event, now);
      const result = await collection.findOneAndUpdate(
        { _id: new ObjectId(id), status: expected },
        { $set: { status: next, updatedAt: now }, $push: { auditTrail: entry } },
        { returnDocument: "after" },
      );
      if (result) return fromDocument(result);
      const current = await collection.findOne({ _id: new ObjectId(id) }, { projection: { status: 1 } });
      if (current) throw transitionConflict(current.status);
      return null;
    },
  };
}

function auditEntry(fromStatus: RequestStatus, toStatus: RequestStatus, event: TransitionEvent, occurredAt: string): AuditEntry {
  const action = event.action === "submit" ? "submitted" : event.action === "approve" ? "approved" : event.action === "reject" ? "rejected" : "archived";
  return { id: new ObjectId().toHexString(), action, actorId: event.actorId, actorName: event.actorName, fromStatus, toStatus, ...(event.note ? { note: event.note } : {}), occurredAt };
}

function transitionConflict(status: RequestStatus) {
  const allowed = status === "draft" ? "submitted" : status === "submitted" ? "approved or rejected" : status === "approved" || status === "rejected" ? "archived" : "left unchanged";
  return new AppError(409, "REQUEST_TRANSITION_CONFLICT", `${status[0]!.toUpperCase()}${status.slice(1)} requests can only be ${allowed}.`);
}
