import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

describe("OpenAPI HTTP interface", () => {
  it("serves the provider-owned OpenAPI 3.1 contract with every envelope example", async () => {
    const app = createApp({ notes: createMemoryNoteRepository(notesFixture) });

    const response = await request(app).get("/openapi.json");

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBe("3.1.0");
    expect(Object.keys(response.body.paths)).toEqual([
      "/api/notes",
      "/api/chat/prompts",
      "/api/chat/conversations",
      "/api/chat/conversations/{id}",
      "/api/chat/conversations/{id}/messages",
      "/api/chat/conversations/{id}/regenerate",
      "/api/chat/conversations/{id}/stop",
      "/api/notes/{id}",
    ]);
    expect(JSON.stringify(response.body)).not.toMatch(/\/api\/v\d/);
    expect(response.body.paths["/api/notes"].post.responses).toMatchObject({
      "201": expect.any(Object),
      "400": expect.any(Object),
      "500": expect.any(Object),
    });
    expect(response.body.paths["/api/notes/{id}"].patch.responses).toMatchObject({
      "200": expect.any(Object),
      "400": expect.any(Object),
      "404": expect.any(Object),
      "409": expect.any(Object),
      "500": expect.any(Object),
    });
    expect(response.body.paths["/api/chat/conversations/{id}/messages"].post.responses["200"].content).toHaveProperty(
      "text/event-stream",
    );
  });
});
