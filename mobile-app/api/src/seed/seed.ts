import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  console.log(`Seeded ${notesFixture.length} notes.`);
} finally {
  await database.close();
}
