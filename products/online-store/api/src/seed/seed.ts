import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { commerceFixture } from "./commerce-fixture.js";
import { up as ensureCommerceIndexes } from "../../migrations/0000000000001-commerce-indexes.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureCommerceIndexes(database.database);
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database.collection<{ _id: string } & typeof commerceFixture>("commerce_state").replaceOne({ _id: "commerce" }, { ...commerceFixture }, { upsert: true });
  console.log(`Seeded ${notesFixture.length} notes, ${commerceFixture.products.length} products, ${commerceFixture.orders.length} orders, and ${commerceFixture.customers.length} customers.`);
} finally {
  await database.close();
}
