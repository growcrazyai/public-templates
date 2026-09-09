import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import {
  createMemoryKeyRepository,
  createMemoryConsoleState,
} from "../src/keys/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { consoleFixture } from "../src/seed/console-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";
import { createMemoryUsageRepository } from "../src/usage/repository.js";

function application() {
  const state = createMemoryConsoleState(consoleFixture);
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    keys: createMemoryKeyRepository(state),
    usage: createMemoryUsageRepository(state),
  });
}

describe("developer console HTTP interface", () => {
  it("seeds five safe key projections and thirty days across four endpoints", async () => {
    const app = application();
    const keys = await request(app).get("/api/keys");
    const usage = await request(app).get("/api/usage");
    expect(keys.body.data).toHaveLength(5);
    expect(JSON.stringify(keys.body)).not.toContain("secretHash");
    expect(
      new Set(usage.body.data.map((item: { date: string }) => item.date)),
    ).toHaveLength(30);
    expect(
      new Set(
        usage.body.data.map(
          (item: { endpoint: string; method: string }) =>
            `${item.method} ${item.endpoint}`,
        ),
      ),
    ).toHaveLength(4);
  });

  it("reveals a created secret once, authenticates it, and records usage", async () => {
    const app = application();
    const created = await request(app)
      .post("/api/keys")
      .send({ name: "Release smoke test", scopes: ["profile:read"] });
    expect(created.status).toBe(201);
    expect(created.body.data.secret).toMatch(/^sk_live_/);
    const id = created.body.data.key.id;
    const secret = created.body.data.secret;
    expect(
      (await request(app).get("/api/keys")).body.data.find(
        (item: { id: string }) => item.id === id,
      ),
    ).not.toHaveProperty("secret");
    const guarded = await request(app)
      .get("/api/demo/profile")
      .set("authorization", `Bearer ${secret}`);
    expect(guarded.status).toBe(200);
    expect(guarded.body.data.keyId).toBe(id);
    const usage = await request(app).get(`/api/usage?keyId=${id}`);
    expect(usage.body.data).toEqual([
      expect.objectContaining({
        endpoint: "/api/demo/profile",
        requestCount: 1,
      }),
    ]);
  });

  it("rotates once, rejects the old secret, and returns the exact repeat conflict", async () => {
    const app = application();
    const created = (
      await request(app)
        .post("/api/keys")
        .send({ name: "One rotation", scopes: ["profile:read"] })
    ).body.data;
    const rotated = await request(app)
      .post(`/api/keys/${created.key.id}/rotate`)
      .send({});
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.secret).not.toBe(created.secret);
    expect(
      (
        await request(app)
          .get("/api/demo/profile")
          .set("authorization", `Bearer ${created.secret}`)
      ).status,
    ).toBe(401);
    expect(
      (
        await request(app)
          .get("/api/demo/profile")
          .set("authorization", `Bearer ${rotated.body.data.secret}`)
      ).status,
    ).toBe(200);
    const repeated = await request(app)
      .post(`/api/keys/${created.key.id}/rotate`)
      .set("x-request-id", "req-repeat-rotate")
      .send({});
    expect(repeated.status).toBe(409);
    expect(repeated.body).toEqual({
      error: {
        code: "KEY_ALREADY_ROTATED",
        message:
          "This key has already been rotated. Create a new key if another secret is required.",
        requestId: "req-repeat-rotate",
      },
    });
  });

  it("revokes a key and denies its next guarded call", async () => {
    const app = application();
    const created = (
      await request(app)
        .post("/api/keys")
        .send({ name: "Short lived key", scopes: ["profile:read"] })
    ).body.data;
    expect(
      (await request(app).post(`/api/keys/${created.key.id}/revoke`).send({}))
        .body.data.status,
    ).toBe("revoked");
    expect(
      (
        await request(app)
          .get("/api/demo/profile")
          .set("authorization", `Bearer ${created.secret}`)
      ).status,
    ).toBe(401);
  });
});
