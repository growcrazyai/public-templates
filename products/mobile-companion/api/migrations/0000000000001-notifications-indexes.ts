import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  const notifications = database.collection("notifications");
  await notifications.createIndex({ createdAt: -1, _id: -1 }, { name: "notifications_created" });
  await notifications.createIndex({ readAt: 1, expiresAt: 1 }, { name: "notifications_unread" });
}

export async function down(database: Db): Promise<void> {
  const notifications = database.collection("notifications");
  await notifications.dropIndex("notifications_created");
  await notifications.dropIndex("notifications_unread");
}
