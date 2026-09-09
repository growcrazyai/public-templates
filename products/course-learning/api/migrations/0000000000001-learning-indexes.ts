import type { Db } from "mongodb";
export async function up(database: Db) { await database.collection("learning_state").createIndex({ "courses.slug": 1 }, { name: "course_slug" }); }
export async function down(database: Db) { await database.collection("learning_state").dropIndex("course_slug"); }
