import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { createMemoryNotificationRepository } from "../src/notifications/repository.js";
import { notificationsFixture } from "../src/seed/notifications-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function app() {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    notifications: createMemoryNotificationRepository(notificationsFixture),
  });
}

describe("notifications HTTP interface", () => {
  it("paginates the seeded read and unread mix with an opaque cursor", async () => {
    const first = await request(app()).get("/api/notifications?limit=5");
    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(5);
    expect(first.body.pageInfo).toMatchObject({ hasMore: true });
    expect(first.body.meta).toEqual({ unreadCount: 7 });

    const second = await request(app()).get(
      `/api/notifications?limit=5&cursor=${encodeURIComponent(first.body.pageInfo.nextCursor)}`,
    );
    expect(second.status).toBe(200);
    expect(
      new Set([...first.body.data, ...second.body.data].map((item) => item.id))
        .size,
    ).toBe(10);
  });

  it("creates a notification, marks one read, then marks the remaining inbox read", async () => {
    const server = app();
    const created = await request(server)
      .post("/api/notifications")
      .set("content-type", "application/json")
      .send({
        title: "Review requested",
        body: "Northwind brief is ready for a glance.",
        deepLink: "/notes/65a000000000000000000001",
        itemId: "65a000000000000000000001",
        expiresAt: null,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.readAt).toBeNull();

    const read = await request(server)
      .patch(`/api/notifications/${created.body.data.id}/read`)
      .set("content-type", "application/json")
      .send({});
    expect(read.status).toBe(200);
    expect(read.body.data.readAt).toBe("2026-09-03T10:30:00.000Z");

    const all = await request(server)
      .post("/api/notifications/read-all")
      .set("content-type", "application/json")
      .send({});
    expect(all.status).toBe(200);
    expect(all.body.data).toEqual({ markedRead: 7 });
  });

  it("returns the canonical not-found envelope for an unknown notification", async () => {
    const missing = await request(app())
      .patch("/api/notifications/65afffffffffffffffffffff/read")
      .set("x-request-id", "req-missing-notification")
      .set("content-type", "application/json")
      .send({});
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({
      error: {
        code: "NOTIFICATION_NOT_FOUND",
        message: "Notification not found.",
        requestId: "req-missing-notification",
      },
    });
  });

  it("rejects a cursor that was not issued by the endpoint", async () => {
    const response = await request(app()).get(
      "/api/notifications?cursor=not-a-cursor",
    );
    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      fields: {
        cursor: ["Use a cursor returned by the notifications endpoint."],
      },
    });
  });
});
