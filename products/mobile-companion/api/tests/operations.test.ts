import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

describe("operations HTTP interface", () => {
  it("reports liveness, database-aware readiness, and request counters", async () => {
    const app = createApp({
      notes: createMemoryNoteRepository(notesFixture),
      pingDatabase: async () => true,
    });

    const live = await request(app).get("/health/live");
    const ready = await request(app).get("/health/ready");
    const metrics = await request(app).get("/metrics");

    expect(live.status).toBe(200);
    expect(live.body).toEqual({ status: "live" });
    expect(ready.status).toBe(200);
    expect(ready.body).toEqual({ status: "ready" });
    expect(metrics.status).toBe(200);
    expect(metrics.headers["content-type"]).toContain("text/plain");
    expect(metrics.text).toContain("web_app_http_requests_total");
    expect(metrics.text).toContain("web_app_process_uptime_seconds");
  });

  it("reports unavailable readiness without changing liveness", async () => {
    const app = createApp({
      notes: createMemoryNoteRepository(notesFixture),
      pingDatabase: async () => false,
    });

    expect((await request(app).get("/health/live")).status).toBe(200);
    expect((await request(app).get("/health/ready")).status).toBe(503);
  });

  it("requires JSON content type for unsafe requests", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const response = await request(app)
      .post("/api/items")
      .set("content-type", "text/plain")
      .set("x-request-id", "req-content-type")
      .send("title=Nope");

    expect(response.status).toBe(415);
    expect(response.body.error).toEqual({
      code: "UNSUPPORTED_MEDIA_TYPE",
      message: "Send the request as application/json.",
      requestId: "req-content-type",
    });
  });
});
