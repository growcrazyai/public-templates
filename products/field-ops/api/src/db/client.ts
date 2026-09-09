import { Binary, MongoClient, type Collection } from "mongodb";

import type { Note } from "../notes/schema.js";
import type { Job } from "../jobs/schema.js";
import type { ChecklistStep } from "../checklists/schema.js";
import type { Capture } from "../captures/schema.js";

type NoteDocument = Omit<Note, "id">;
type JobDocument = Omit<Job, "id">;
type StepDocument = Omit<ChecklistStep, "id">;
type CaptureDocument = Omit<Capture, "id"> & { photoData?: Binary };

export async function connectDatabase(url: string): Promise<{
  client: MongoClient;
  notes: Collection<NoteDocument>;
  jobs: Collection<JobDocument>;
  checklistSteps: Collection<StepDocument>;
  captures: Collection<CaptureDocument>;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}> {
  const client = new MongoClient(url, { appName: "web-app-api" });
  await client.connect();
  const database = client.db();
  return {
    client,
    notes: database.collection<NoteDocument>("notes"),
    jobs: database.collection<JobDocument>("jobs"),
    checklistSteps: database.collection<StepDocument>("checklist_steps"),
    captures: database.collection<CaptureDocument>("captures"),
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
