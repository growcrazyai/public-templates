import { MongoClient, type Collection } from "mongodb";

import type { LiveUserDocument, ProjectDocument, SharedNoteDocument } from "../live/repository.js";
import type { Note } from "../notes/schema.js";

type NoteDocument = Omit<Note, "id">;

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  liveUsers: Collection<LiveUserDocument>;
  projects: Collection<ProjectDocument>;
  sharedNotes: Collection<SharedNoteDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    liveUsers: database.collection<LiveUserDocument>("live_users"),
    projects: database.collection<ProjectDocument>("projects"),
    sharedNotes: database.collection<SharedNoteDocument>("shared_notes"),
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
