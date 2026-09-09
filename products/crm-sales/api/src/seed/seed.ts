import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureCrmIndexes } from "../../migrations/0000000000001-crm-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { crmFixture } from "./crm-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureCrmIndexes(database.client.db());
  await database.notes.deleteMany({});
  await Promise.all([database.activities.deleteMany({}), database.companies.deleteMany({}), database.contacts.deleteMany({}), database.deals.deleteMany({})]);
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.companies.insertMany(crmFixture.companies.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.contacts.insertMany(crmFixture.contacts.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.deals.insertMany(crmFixture.deals.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  await database.activities.insertMany(crmFixture.activities.map(({ id, ...item }) => ({ ...item, _id: new ObjectId(id) })));
  console.log(`Seeded ${notesFixture.length} notes, ${crmFixture.contacts.length} contacts, ${crmFixture.companies.length} companies, ${crmFixture.deals.length} deals, and ${crmFixture.activities.length} activities.`);
} finally {
  await database.close();
}
