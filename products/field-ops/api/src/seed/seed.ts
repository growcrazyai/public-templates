import { Binary, ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureFieldOpsIndexes } from "../../migrations/0000000000001-field-ops-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { jobsFixture } from "./jobs-fixture.js";
import { checklistStepsFixture } from "./checklists-fixture.js";
import { capturesFixture } from "./captures-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureFieldOpsIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.jobs.deleteMany({});
  await database.checklistSteps.deleteMany({});
  await database.captures.deleteMany({});
  await database.jobs.insertMany(
    jobsFixture.map(({ id, ...job }) => ({ ...job, _id: new ObjectId(id) })),
  );
  await database.checklistSteps.insertMany(
    checklistStepsFixture.map(({ id, ...step }) => ({
      ...step,
      _id: new ObjectId(id),
    })),
  );
  await database.captures.insertMany(
    capturesFixture.map(({ id, ...capture }) => ({
      ...capture,
      photoData: new Binary(Buffer.from([0xff, 0xd8, 0xff, 0xd9])),
      _id: new ObjectId(id),
    })),
  );
  console.log(
    `Seeded ${jobsFixture.length} jobs, ${checklistStepsFixture.length} steps, and ${capturesFixture.length} capture.`,
  );
} finally {
  await database.close();
}
