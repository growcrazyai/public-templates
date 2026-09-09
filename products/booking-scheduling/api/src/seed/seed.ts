import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureSchedulingIndexes } from "../../migrations/0000000000001-scheduling-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { schedulingFixture } from "./scheduling-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureSchedulingIndexes(database.client.db());
  await database.notes.deleteMany({});
  await Promise.all([database.services.deleteMany({}), database.availabilityRules.deleteMany({}), database.availabilityExceptions.deleteMany({}), database.bookings.deleteMany({})]);
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.services.insertMany(schedulingFixture.services.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.availabilityRules.insertMany(schedulingFixture.rules.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.availabilityExceptions.insertMany(schedulingFixture.exceptions.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.bookings.insertMany(schedulingFixture.bookings.map(({ id, ...item }) => ({ ...item, ...((item.status === "pending" || item.status === "confirmed") ? { slotKey: `${item.serviceId}:${item.startAt}` } : {}), _id: new ObjectId(id) })));
  console.log(`Seeded ${notesFixture.length} notes, ${schedulingFixture.services.length} services, and ${schedulingFixture.bookings.length} bookings.`);
} finally {
  await database.close();
}
