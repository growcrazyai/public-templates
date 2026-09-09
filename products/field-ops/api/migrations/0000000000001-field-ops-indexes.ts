import type { Db } from "mongodb";

export async function up(database: Db): Promise<void> {
  await database
    .collection("jobs")
    .createIndex({ windowStart: 1, _id: 1 }, { name: "jobs_window" });
  await database
    .collection("checklist_steps")
    .createIndex(
      { jobId: 1, position: 1 },
      { name: "steps_job_order", unique: true },
    );
  await database
    .collection("captures")
    .createIndex(
      { jobId: 1, stepId: 1, createdAt: -1 },
      { name: "captures_step" },
    );
}

export async function down(database: Db): Promise<void> {
  await database.collection("jobs").dropIndex("jobs_window");
  await database.collection("checklist_steps").dropIndex("steps_job_order");
  await database.collection("captures").dropIndex("captures_step");
}
