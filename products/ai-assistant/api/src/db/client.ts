import { MongoClient, type Collection } from "mongodb";

import type { ConversationDocument } from "../chat/repository.js";
import type { Note } from "../notes/schema.js";

type NoteDocument = Omit<Note, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  conversations: Collection<ConversationDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    conversations: database.collection<ConversationDocument>("conversations"),
    async ping() {
      try {
        return (await database.command({ ping: 1 })).ok === 1;
      } catch {
        return false;
      }
    },
    close: () => client.close(),
  };
}
