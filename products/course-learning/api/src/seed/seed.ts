import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { up as ensureLearningIndexes } from "../../migrations/0000000000001-learning-indexes.js";
import { learningFixture } from "./learning-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureLearningIndexes(database.database);
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database.collection<{ _id: string } & typeof learningFixture>("learning_state").updateOne({ _id: "learning" }, { $set: learningFixture }, { upsert: true });
  console.log(`Seeded ${notesFixture.length} notes, ${learningFixture.courses.length} courses, ${learningFixture.learners.length} learners, and ${learningFixture.enrollments.length} enrollments.`);
} finally {
  await database.close();
}
