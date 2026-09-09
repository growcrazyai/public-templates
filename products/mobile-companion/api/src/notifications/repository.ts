import { ObjectId, type Collection, type Filter, type WithId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type {
  CreateNotificationInput,
  ListNotificationsQuery,
  Notification,
} from "./schema.js";

const DEMO_NOW = "2026-09-03T10:30:00.000Z";
export type NotificationPage = {
  data: Notification[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
  meta: { unreadCount: number };
};
export interface NotificationRepository {
  list(query: ListNotificationsQuery): Promise<NotificationPage>;
  create(input: CreateNotificationInput): Promise<Notification>;
  markRead(id: string): Promise<Notification | null>;
  markAllRead(): Promise<number>;
}

type NotificationCursor = Pick<Notification, "createdAt" | "id">;
const encodeCursor = ({ createdAt, id }: NotificationCursor) =>
  Buffer.from(JSON.stringify([createdAt, id])).toString("base64url");
const decodeCursor = (cursor: string): NotificationCursor => {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    );
    if (
      !Array.isArray(value) ||
      value.length !== 2 ||
      typeof value[0] !== "string" ||
      Number.isNaN(Date.parse(value[0])) ||
      typeof value[1] !== "string" ||
      !/^[a-f0-9]{24}$/.test(value[1])
    ) {
      throw new Error("invalid cursor");
    }
    return { createdAt: value[0], id: value[1] };
  } catch {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Check the highlighted fields.",
      {
        cursor: ["Use a cursor returned by the notifications endpoint."],
      },
    );
  }
};
const isActiveUnread = (item: Notification) =>
  item.readAt === null &&
  (item.expiresAt === null || item.expiresAt > DEMO_NOW);

export function createMemoryNotificationRepository(
  initial: Notification[],
): NotificationRepository {
  let notifications = structuredClone(initial);
  let sequence = 0;
  return {
    async list(query) {
      const ordered = notifications.toSorted(
        (left, right) =>
          right.createdAt.localeCompare(left.createdAt) ||
          right.id.localeCompare(left.id),
      );
      const cursor = query.cursor ? decodeCursor(query.cursor) : null;
      const start = cursor
        ? Math.max(
            0,
            ordered.findIndex(
              (item) =>
                item.id === cursor.id && item.createdAt === cursor.createdAt,
            ) + 1,
          )
        : 0;
      const page = ordered.slice(start, start + query.limit);
      const hasMore = start + query.limit < ordered.length;
      return {
        data: structuredClone(page),
        pageInfo: {
          nextCursor:
            hasMore && page.length ? encodeCursor(page.at(-1)!) : null,
          hasMore,
        },
        meta: { unreadCount: notifications.filter(isActiveUnread).length },
      };
    },
    async create(input) {
      const notification: Notification = {
        ...input,
        targetValid: true,
        id: new ObjectId().toHexString(),
        createdAt: `2026-09-03T10:${String(20 + sequence++).padStart(2, "0")}:00.000Z`,
        readAt: null,
      };
      notifications.push(notification);
      return structuredClone(notification);
    },
    async markRead(id) {
      const item = notifications.find((notification) => notification.id === id);
      if (!item) return null;
      item.readAt ??= DEMO_NOW;
      return structuredClone(item);
    },
    async markAllRead() {
      let count = 0;
      for (const item of notifications) {
        if (!isActiveUnread(item)) continue;
        item.readAt = DEMO_NOW;
        count += 1;
      }
      return count;
    },
  };
}

type NotificationDocument = Omit<Notification, "id">;
const fromDocument = (
  document: WithId<NotificationDocument>,
): Notification => ({
  ...document,
  id: document._id.toHexString(),
});

export function createMongoNotificationRepository(
  collection: Collection<NotificationDocument>,
): NotificationRepository {
  return {
    async list(query) {
      const cursor = query.cursor ? decodeCursor(query.cursor) : null;
      const filter: Filter<NotificationDocument> = cursor
        ? {
            $or: [
              { createdAt: { $lt: cursor.createdAt } },
              {
                createdAt: cursor.createdAt,
                _id: { $lt: new ObjectId(cursor.id) },
              },
            ],
          }
        : {};
      const documents = await collection
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .limit(query.limit + 1)
        .toArray();
      const hasMore = documents.length > query.limit;
      const page = documents.slice(0, query.limit);
      const unreadCount = await collection.countDocuments({
        readAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: DEMO_NOW } }],
      });
      return {
        data: page.map(fromDocument),
        pageInfo: {
          nextCursor:
            hasMore && page.length
              ? encodeCursor({
                  createdAt: page.at(-1)!.createdAt,
                  id: page.at(-1)!._id.toHexString(),
                })
              : null,
          hasMore,
        },
        meta: { unreadCount },
      };
    },
    async create(input) {
      const document: NotificationDocument = {
        ...input,
        targetValid: true,
        createdAt: new Date().toISOString(),
        readAt: null,
      };
      const result = await collection.insertOne(document);
      return { ...document, id: result.insertedId.toHexString() };
    },
    async markRead(id) {
      const result = await collection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { readAt: new Date().toISOString() } },
        { returnDocument: "after" },
      );
      return result ? fromDocument(result) : null;
    },
    async markAllRead() {
      const result = await collection.updateMany(
        {
          readAt: null,
          $or: [{ expiresAt: null }, { expiresAt: { $gt: DEMO_NOW } }],
        },
        { $set: { readAt: new Date().toISOString() } },
      );
      return result.modifiedCount;
    },
  };
}
