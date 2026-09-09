import { ObjectId } from "mongodb";

import { up as ensureNotesIndexes } from "../../migrations/0000000000000-notes-indexes.js";
import { up as ensureSaasIndexes } from "../../migrations/0000000000001-saas-indexes.js";
import { env } from "../config/env.js";
import { connectDatabase } from "../db/client.js";
import { notesFixture } from "./notes-fixture.js";
import {
  authFixture,
  billingFixture,
  organizationFixture,
} from "./saas-fixture.js";

const database = await connectDatabase(env.MONGO_URL);

try {
  await ensureNotesIndexes(database.client.db());
  await ensureSaasIndexes(database.database);
  await database.notes.deleteMany({});
  await database.notes.insertMany(
    notesFixture.map(({ id, ...note }) => ({ ...note, _id: new ObjectId(id) })),
  );
  for (const collection of [
    "users",
    "sessions",
    "password_reset_tokens",
    "verification_tokens",
    "organizations",
    "memberships",
    "invitations",
    "subscriptions",
    "invoices",
    "billing_events",
  ]) {
    await database.database.collection(collection).deleteMany({});
  }
  await database.database.collection("users").insertMany(authFixture.users);
  await database.database
    .collection("sessions")
    .insertMany(authFixture.sessions);
  await database.database
    .collection("password_reset_tokens")
    .insertMany(authFixture.resetTokens);
  await database.database
    .collection("verification_tokens")
    .insertMany(authFixture.verificationTokens);
  await database.database
    .collection("organizations")
    .insertMany(organizationFixture.organizations);
  await database.database
    .collection("memberships")
    .insertMany(organizationFixture.memberships);
  await database.database
    .collection("subscriptions")
    .insertMany(billingFixture.subscriptions);
  await database.database
    .collection("invoices")
    .insertMany(billingFixture.invoices);
  console.log(
    `Seeded ${notesFixture.length} notes, ${authFixture.users.length} users, and ${organizationFixture.organizations.length} organizations.`,
  );
} finally {
  await database.close();
}
