import { MongoClient, type Collection, type Db } from "mongodb";

import type { Note } from "../notes/schema.js";

type NoteDocument = Omit<Note, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  database: Db;
  notes: Collection<NoteDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    database,
    notes: database.collection<NoteDocument>("notes"),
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
