import { ObjectId, type Collection, type WithId } from "mongodb";

import type { Conversation } from "./schema.js";

export interface ChatRepository {
  list(): Promise<Conversation[]>;
  get(id: string): Promise<Conversation | null>;
  create(conversation: Conversation): Promise<Conversation>;
  save(conversation: Conversation): Promise<Conversation>;
}

export function createMemoryChatRepository(initial: Conversation[]): ChatRepository {
  let conversations = structuredClone(initial);
  return {
    async list() {
      return structuredClone(conversations.toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt)));
    },
    async get(id) {
      return structuredClone(conversations.find((conversation) => conversation.id === id) ?? null);
    },
    async create(conversation) {
      conversations.push(structuredClone(conversation));
      return structuredClone(conversation);
    },
    async save(conversation) {
      const index = conversations.findIndex((item) => item.id === conversation.id);
      if (index === -1) conversations.push(structuredClone(conversation));
      else conversations[index] = structuredClone(conversation);
      return structuredClone(conversation);
    },
  };
}

export type ConversationDocument = Omit<Conversation, "id">;

function fromDocument(document: WithId<ConversationDocument>): Conversation {
  return { ...document, id: document._id.toHexString() };
}

export function createMongoChatRepository(collection: Collection<ConversationDocument>): ChatRepository {
  return {
    async list() {
      return (await collection.find({}).sort({ updatedAt: -1, _id: 1 }).toArray()).map(fromDocument);
    },
    async get(id) {
      const document = await collection.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument(document) : null;
    },
    async create(conversation) {
      const { id, ...document } = conversation;
      await collection.insertOne({ ...document, _id: new ObjectId(id) } as WithId<ConversationDocument>);
      return structuredClone(conversation);
    },
    async save(conversation) {
      const { id, ...document } = conversation;
      await collection.replaceOne({ _id: new ObjectId(id) }, document, { upsert: true });
      return structuredClone(conversation);
    },
  };
}
