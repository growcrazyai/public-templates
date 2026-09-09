import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureConsoleIndexes } from "../../migrations/0000000000001-console-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { consoleFixture } from "./console-fixture.js";
import type { ConsoleData } from "../keys/repository.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureConsoleIndexes(database.database);
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database
    .collection<ConsoleData & { _id: "console" }>("console_state")
    .replaceOne({ _id: "console" }, consoleFixture, { upsert: true });
  console.log(
    `Seeded ${notesFixture.length} notes, ${consoleFixture.keys.length} keys, and ${consoleFixture.usage.length} usage records.`,
  );
} finally {
  await database.close();
}
