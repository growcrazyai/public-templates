import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureWorkIndexes } from "../../migrations/0000000000001-work-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { workFixture } from "./work-fixture.js";
import type { WorkData } from "../tasks/repository.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureWorkIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database.collection<WorkData & { _id: string }>("work_state").replaceOne({ _id: "work" }, structuredClone(workFixture), { upsert: true });
  console.log(`Seeded ${notesFixture.length} notes, ${workFixture.projects.length} projects, ${workFixture.tasks.length} tasks, ${workFixture.people.length} people, and ${workFixture.comments.length} comments.`);
} finally {
  await database.close();
}
