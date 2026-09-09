import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  await database.collection("projects").createIndex({ "memberships.userId": 1, createdAt: 1 }, { name: "projects_members" });
  await database.collection("shared_notes").createIndex({ projectId: 1, updatedAt: -1 }, { name: "shared_notes_project" });
}

export async function down(database: Db): Promise<void> {
  await database.collection("projects").dropIndex("projects_members");
  await database.collection("shared_notes").dropIndex("shared_notes_project");
}
