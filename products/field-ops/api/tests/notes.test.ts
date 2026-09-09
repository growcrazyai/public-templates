import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

describe("notes HTTP interface", () => {
  it("returns the first populated page in the collection envelope", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const response = await request(app).get(
      "/api/notes?page=1&sort=updated-desc",
    );

    expect(response.status).toBe(200);
    expect(response.body.pageInfo).toEqual({
      page: 1,
      pageSize: 10,
      total: 18,
      hasNext: true,
    });
    expect(response.body.data).toHaveLength(10);
    expect(response.body.data[0]).toMatchObject({
      title: "Release checklist",
      pinned: true,
    });
  });

  it("filters notes and rejects an unknown sort instead of silently changing it", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const filtered = await request(app).get(
      "/api/notes?q=%E6%97%A5%E6%9C%AC%E8%AA%9E&sort=title-asc&page=1",
    );
    const invalid = await request(app)
      .get("/api/notes?sort=created-desc")
      .set("x-request-id", "req-invalid-sort");

    expect(filtered.status).toBe(200);
    expect(filtered.body).toMatchObject({
      pageInfo: { total: 1, hasNext: false },
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the highlighted fields.",
        fields: {
          sort: [
            'Invalid option: expected one of "updated-desc"|"updated-asc"|"title-asc"|"title-desc"',
          ],
        },
        requestId: "req-invalid-sort",
      },
    });
  });

  it("creates, reads, updates, and deletes a note through single-resource envelopes", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const created = await request(app)
      .post("/api/notes")
      .set("content-type", "application/json")
      .send({
        title: "Printer setup",
        body: "Use the wired profile in the south room.",
        pinned: false,
      });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      title: "Printer setup",
      pinned: false,
    });

    const read = await request(app).get(`/api/notes/${created.body.data.id}`);
    expect(read.status).toBe(200);
    expect(read.body).toEqual({ data: created.body.data });

    const updated = await request(app)
      .patch(`/api/notes/${created.body.data.id}`)
      .set("content-type", "application/json")
      .send({
        title: "Printer setup complete",
        updatedAt: created.body.data.updatedAt,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.title).toBe("Printer setup complete");

    const removed = await request(app).delete(
      `/api/notes/${created.body.data.id}`,
    );
    expect(removed.status).toBe(204);
    expect(removed.text).toBe("");

    const missing = await request(app)
      .get(`/api/notes/${created.body.data.id}`)
      .set("x-request-id", "req-missing-note");
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({
      error: {
        code: "NOTE_NOT_FOUND",
        message: "Note not found.",
        requestId: "req-missing-note",
      },
    });
  });

  it("returns field errors and preserves one consistent validation envelope", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const response = await request(app)
      .post("/api/notes")
      .set("content-type", "application/json")
      .set("x-request-id", "req-create-validation")
      .send({ title: "", body: "Draft stays in the browser.", pinned: false });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the highlighted fields.",
        fields: { title: ["Enter a title"] },
        requestId: "req-create-validation",
      },
    });
  });

  it("returns a conflict envelope for a stale update token", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });
    const current = notesFixture[0]!;

    const first = await request(app)
      .patch(`/api/notes/${current.id}`)
      .set("content-type", "application/json")
      .send({
        body: "The first editor saved this version.",
        updatedAt: current.updatedAt,
      });
    const stale = await request(app)
      .patch(`/api/notes/${current.id}`)
      .set("content-type", "application/json")
      .set("x-request-id", "req-stale-note")
      .send({
        body: "The second editor still has the old version.",
        updatedAt: current.updatedAt,
      });

    expect(first.status).toBe(200);
    expect(stale.status).toBe(409);
    expect(stale.body).toEqual({
      error: {
        code: "NOTE_CONFLICT",
        message:
          "This note changed after you opened it. Review the latest version and try again.",
        requestId: "req-stale-note",
      },
    });
  });

  it("does not leak internals when the repository fails", async () => {
    const repository = createMemoryNoteRepository(notesFixture);
    repository.list = async () => {
      throw new Error("mongodb://operator:secret@private-host/notes");
    };
    const app = createApp({ notes: repository });

    const response = await request(app)
      .get("/api/notes")
      .set("x-request-id", "req-internal");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "The request could not be completed.",
        requestId: "req-internal",
      },
    });
    expect(response.text).not.toContain("private-host");
  });
});
