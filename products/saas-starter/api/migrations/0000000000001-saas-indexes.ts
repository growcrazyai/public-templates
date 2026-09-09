import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  await database.collection("users").createIndex({ email: 1 }, { unique: true, name: "users_email_unique" });
  await database.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true, name: "sessions_token_unique" });
  await database.collection("sessions").createIndex({ expiresAt: 1 }, { name: "sessions_expiry_lookup" });
  await database.collection("organizations").createIndex({ slug: 1 }, { unique: true, name: "organizations_slug_unique" });
  await database.collection("memberships").createIndex({ organizationId: 1, userId: 1 }, { unique: true, name: "membership_unique" });
  await database.collection("billing_events").createIndex({ eventId: 1 }, { unique: true, name: "billing_event_unique" });
}

export async function down(): Promise<void> {
  throw new Error("Forward-only migration");
}
