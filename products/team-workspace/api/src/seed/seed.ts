import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureLiveIndexes } from "../../migrations/0000000000001-live-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { liveFixture } from "./live-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureLiveIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await Promise.all([database.liveUsers.deleteMany({}), database.projects.deleteMany({}), database.sharedNotes.deleteMany({})]);
  await database.liveUsers.insertMany(liveFixture.users.map(({ id, ...user }) => ({ ...user, _id: new ObjectId(id) })));
  await database.projects.insertMany(liveFixture.projects.map(({ id, ...project }) => ({ ...project, _id: new ObjectId(id) })));
  await database.sharedNotes.insertMany(liveFixture.notes.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })));
  console.log(`Seeded ${notesFixture.length} notes, ${liveFixture.projects.length} projects, ${liveFixture.notes.length} shared notes, and ${liveFixture.users.length} users.`);
} finally {
  await database.close();
}
