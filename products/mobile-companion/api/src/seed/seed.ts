import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureNotificationIndexes } from "../../migrations/0000000000001-notifications-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { notificationsFixture } from "./notifications-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureNotificationIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notifications.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.notifications.insertMany(
    notificationsFixture.map(({ id, ...notification }) => ({
      ...notification,
      _id: new ObjectId(id),
    })),
  );
  console.log(`Seeded ${notesFixture.length} items and ${notificationsFixture.length} notifications.`);
} finally {
  await database.close();
}
