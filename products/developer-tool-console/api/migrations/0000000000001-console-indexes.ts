import type { Db } from "mongodb";
export async function up(db: Db) {
  await db.collection("console_state").createIndex({ revision: 1 });
}
export async function down(db: Db) {
  await db.collection("console_state").dropIndex("revision_1");
}
