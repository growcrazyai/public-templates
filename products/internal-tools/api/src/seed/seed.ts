import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureRequestIndexes } from "../../migrations/0000000000001-request-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { requestsFixture } from "./requests-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureRequestIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.requests.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.requests.insertMany(
    requestsFixture.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })),
  );
  console.log(`Seeded ${notesFixture.length} notes and ${requestsFixture.length} requests.`);
} finally {
  await database.close();
}
