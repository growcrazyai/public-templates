import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureConversationIndexes } from "../../migrations/0000000000001-conversation-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { conversationsFixture } from "./chat-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureConversationIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.conversations.deleteMany({});
  await database.conversations.insertMany(
    conversationsFixture.map(({ id, ...conversation }) => ({ ...conversation, _id: new ObjectId(id) })),
  );
  console.log(`Seeded ${notesFixture.length} notes and ${conversationsFixture.length} conversations.`);
} finally {
  await database.close();
}
