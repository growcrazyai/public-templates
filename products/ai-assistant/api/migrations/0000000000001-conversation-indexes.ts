import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  const conversations = database.collection("conversations");
  await conversations.createIndex({ updatedAt: -1, _id: 1 }, { name: "conversations_updated" });
  await conversations.createIndex({ status: 1, updatedAt: -1 }, { name: "conversations_status" });
}

export async function down(database: Db): Promise<void> {
  const conversations = database.collection("conversations");
  await conversations.dropIndex("conversations_updated");
  await conversations.dropIndex("conversations_status");
}
