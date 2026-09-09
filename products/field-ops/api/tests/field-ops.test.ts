import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryCaptureRepository } from "../src/captures/repository.js";
import { createMemoryChecklistRepository } from "../src/checklists/repository.js";
import { createMemoryJobRepository } from "../src/jobs/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { checklistStepsFixture } from "../src/seed/checklists-fixture.js";
import { jobsFixture } from "../src/seed/jobs-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function app() {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    jobs: createMemoryJobRepository(jobsFixture),
    checklists: createMemoryChecklistRepository(
      checklistStepsFixture,
      jobsFixture,
    ),
    captures: createMemoryCaptureRepository(),
  });
}

describe("field operations HTTP interface", () => {
  it("lists six scheduled jobs and preserves ordered 5–12 step checklists", async () => {
    const jobs = await request(app()).get("/api/jobs?scope=all");
    expect(jobs.status).toBe(200);
    expect(jobs.body.data).toHaveLength(6);
    expect(
      new Set(jobs.body.data.map((job: { status: string }) => job.status)),
    ).toEqual(new Set(["assigned", "in-progress", "done"]));

    const counts = await Promise.all(
      jobsFixture.map(
        async (job) =>
          (await request(app()).get(`/api/jobs/${job.id}/checklist`)).body.data
            .length,
      ),
    );
    expect(counts).toEqual([5, 6, 7, 8, 10, 12]);
  });

  it("replays a queued completion and rejects a stale assignment snapshot", async () => {
    const step = checklistStepsFixture.find(
      (candidate) => candidate.jobId === jobsFixture[0]!.id,
    )!;
    const server = app();
    const replayed = await request(server)
      .patch(`/api/checklists/${step.id}`)
      .set("content-type", "application/json")
      .send({
        completed: true,
        value: null,
        assigneeId: jobsFixture[0]!.assigneeId,
        queuedAt: "2026-09-03T11:40:00.000Z",
      });
    expect(replayed.status).toBe(200);
    expect(replayed.body.data).toMatchObject({
      completedBy: jobsFixture[0]!.assigneeId,
      syncState: "synced",
    });

    const conflict = await request(server)
      .patch(`/api/checklists/${step.id}`)
      .set("x-request-id", "req-reassigned")
      .set("content-type", "application/json")
      .send({
        completed: true,
        value: null,
        assigneeId: "67c000000000000000000002",
        queuedAt: "2026-09-03T11:41:00.000Z",
      });
    expect(conflict.status).toBe(409);
    expect(conflict.body).toEqual({
      error: {
        code: "JOB_REASSIGNED",
        message:
          "This job was reassigned while the update was offline. Refresh the job before retrying.",
        requestId: "req-reassigned",
      },
    });
  });

  it("validates multipart photo type and returns durable capture metadata", async () => {
    const step = checklistStepsFixture[2]!;
    const fields = {
      jobId: step.jobId,
      stepId: step.id,
      userId: jobsFixture[0]!.assigneeId,
      note: "Equipment plate is readable.",
    };
    const invalid = await request(app())
      .post("/api/captures")
      .field(fields)
      .attach("photo", Buffer.from("plain text"), {
        filename: "plate.txt",
        contentType: "text/plain",
      });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("PHOTO_INVALID");

    const spoofed = await request(app())
      .post("/api/captures")
      .field(fields)
      .attach("photo", Buffer.from("not really a jpeg"), {
        filename: "plate.jpg",
        contentType: "image/jpeg",
      });
    expect(spoofed.status).toBe(400);
    expect(spoofed.body.error.code).toBe("PHOTO_INVALID");

    const valid = await request(app())
      .post("/api/captures")
      .field(fields)
      .attach("photo", Buffer.from([0xff, 0xd8, 0xff, 0xd9]), {
        filename: "plate.jpg",
        contentType: "image/jpeg",
      });
    expect(valid.status).toBe(201);
    expect(valid.body.data).toMatchObject({
      ...fields,
      photo: { fileName: "plate.jpg", mimeType: "image/jpeg", size: 4 },
    });
  });
});
