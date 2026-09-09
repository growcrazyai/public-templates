import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  await database.collection("companies").createIndex({ name: "text", domain: "text", industry: "text" }, { name: "companies_search" });
  await database.collection("contacts").createIndex({ name: "text", email: "text", companyName: "text" }, { name: "contacts_search" });
  await database.collection("contacts").createIndex({ companyId: 1, name: 1 }, { name: "contacts_company" });
  await database.collection("deals").createIndex({ name: "text", companyName: "text", contactName: "text" }, { name: "deals_search" });
  await database.collection("deals").createIndex({ stage: 1, value: -1, _id: 1 }, { name: "deals_pipeline" });
  await database.collection("activities").createIndex({ recordType: 1, recordId: 1, occurredAt: -1 }, { name: "activities_record" });
}

export async function down(database: Db): Promise<void> {
  await database.collection("companies").dropIndexes(); await database.collection("contacts").dropIndexes();
  await database.collection("deals").dropIndexes(); await database.collection("activities").dropIndexes();
}
