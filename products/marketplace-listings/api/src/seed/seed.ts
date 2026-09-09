import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureMarketplaceIndexes } from "../../migrations/0000000000001-marketplace-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import { marketplaceFixture } from "./marketplace-fixture.js";
import type { MarketplaceData } from "../enquiries/repository.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureMarketplaceIndexes(database.client.db());
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  await database.database.collection<MarketplaceData & { _id: string }>("marketplace_state").replaceOne(
    { _id: "marketplace" },
    structuredClone(marketplaceFixture),
    { upsert: true },
  );
  console.log(`Seeded ${notesFixture.length} notes, ${marketplaceFixture.sellers.length} sellers, ${marketplaceFixture.listings.length} listings, and ${marketplaceFixture.enquiries.length} enquiries.`);
} finally {
  await database.close();
}
