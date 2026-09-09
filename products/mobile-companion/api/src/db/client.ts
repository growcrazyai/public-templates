import { MongoClient, type Collection } from "mongodb";

import type { Note } from "../notes/schema.js";
import type { Notification } from "../notifications/schema.js";

type NoteDocument = Omit<Note, "id">;
type NotificationDocument = Omit<Notification, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  notifications: Collection<NotificationDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    notifications: database.collection<NotificationDocument>("notifications"),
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
