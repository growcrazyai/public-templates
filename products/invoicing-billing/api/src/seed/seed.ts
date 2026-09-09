import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureBillingIndexes } from "../../migrations/0000000000001-billing-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { billingFixture } from "./billing-fixture.js";
import type { BillingData } from "../invoices/repository.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureBillingIndexes(database.database);
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database
    .collection<BillingData & { _id: "billing" }>("billing_state")
    .replaceOne({ _id: "billing" }, billingFixture, { upsert: true });
  console.log(
    `Seeded ${notesFixture.length} notes, ${billingFixture.clients.length} clients, ${billingFixture.invoices.length} invoices, and ${billingFixture.payments.length} payments.`,
  );
} finally {
  await database.close();
}
