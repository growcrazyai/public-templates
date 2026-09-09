import assert from "node:assert/strict";
import test from "node:test";

import { ApiError, createNote, deleteNote, getNote, listNotes, updateNote } from "@/lib/api/client";

test("the shipped mobile client runs through the live items contract", async () => {
  const seeded = await listNotes({ page: 1, q: "", sort: "updated-desc" });
  assert.deepEqual(seeded.pageInfo, { page: 1, pageSize: 10, total: 20, hasNext: true });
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
      error instanceof ApiError && error.status === 409 && error.code === "ITEM_CONFLICT",
  );

  await deleteNote(created.id);
  await assert.rejects(
    getNote(created.id),
    (error: unknown) =>
      error instanceof ApiError && error.status === 404 && error.code === "ITEM_NOT_FOUND",
  );
});
