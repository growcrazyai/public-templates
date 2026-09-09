import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  const requests = database.collection("requests");
  await requests.createIndex({ title: "text", description: "text", requesterName: "text" }, { name: "requests_search" });
  await requests.createIndex({ status: 1, type: 1, updatedAt: -1, _id: 1 }, { name: "requests_queue" });
  await requests.createIndex({ "approver.id": 1, status: 1, updatedAt: -1 }, { name: "requests_approver" });
}

export async function down(database: Db): Promise<void> {
  const requests = database.collection("requests");
  await requests.dropIndex("requests_search");
  await requests.dropIndex("requests_queue");
  await requests.dropIndex("requests_approver");
}
