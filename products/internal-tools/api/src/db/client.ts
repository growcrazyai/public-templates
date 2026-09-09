import { MongoClient, type Collection } from "mongodb";

import type { Note } from "../notes/schema.js";
import type { InternalRequest } from "../requests/schema.js";

type NoteDocument = Omit<Note, "id">;
type RequestDocument = Omit<InternalRequest, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  requests: Collection<RequestDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    requests: database.collection<RequestDocument>("requests"),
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
