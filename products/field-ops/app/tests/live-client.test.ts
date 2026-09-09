import assert from "node:assert/strict";
import test from "node:test";

import {
  ApiError,
  completeChecklistStep,
  createNote,
  deleteNote,
  getChecklist,
  getNote,
  listJobs,
  listNotes,
  updateNote,
} from "@/lib/api/client";

test("the shipped mobile client runs through the live notes contract", async () => {
  const seeded = await listNotes({ page: 1, q: "", sort: "updated-desc" });
  assert.deepEqual(seeded.pageInfo, { page: 1, pageSize: 10, total: 18, hasNext: true });
  assert.equal(seeded.data.length, 10);

  const created = (
    await createNote({
      title: "Pocket client proof",
      body: "Created through the client imported by the app.",
      pinned: true,
    })
  ).data;
  assert.deepEqual((await getNote(created.id)).data, created);

  const updated = (
    await updateNote(created, {
      title: "Pocket client complete",
      body: created.body,
      pinned: false,
    })
  ).data;
  assert.equal(updated.title, "Pocket client complete");
  assert.equal(updated.pinned, false);

  await assert.rejects(
    updateNote(created, {
      title: "Stale device write",
      body: created.body,
      pinned: created.pinned,
    }),
    (error: unknown) =>
      error instanceof ApiError && error.status === 409 && error.code === "NOTE_CONFLICT",
  );

  await deleteNote(created.id);
  await assert.rejects(
    getNote(created.id),
    (error: unknown) =>
      error instanceof ApiError && error.status === 404 && error.code === "NOTE_NOT_FOUND",
  );
});

test("the shipped mobile client reads jobs and replays a checklist completion", async () => {
  const jobs = await listJobs("today");
  assert.equal(jobs.data.length, 3);
  const job = jobs.data[0]!;
  const checklist = await getChecklist(job.id);
  assert.equal(checklist.data.length, 5);
  const step = checklist.data[0]!;
  const replayed = await completeChecklistStep(step.id, {
    completed: true,
    value: null,
    assigneeId: job.assigneeId,
    queuedAt: "2026-09-03T11:50:00.000Z",
  });
  assert.equal(replayed.data.syncState, "synced");
});
