import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryChatRepository } from "../src/chat/repository.js";
import { createFakeChatProvider } from "../src/chat/provider.js";
import { conversationsFixture } from "../src/seed/chat-fixture.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function createTestApp(delayMs = 0) {
  return createApp({
    notes: createMemoryNoteRepository(notesFixture),
    conversations: createMemoryChatRepository(conversationsFixture),
    chatProvider: createFakeChatProvider({ delayMs }),
  });
}

function events(body: string): Array<{ event: string; data: Record<string, unknown> }> {
  return body
    .trim()
    .split("\n\n")
    .map((block) => {
      const lines = block.split("\n");
      return {
        event: lines[0]!.replace("event: ", ""),
        data: JSON.parse(lines[1]!.replace("data: ", "")) as Record<string, unknown>,
      };
    });
}

describe("chat HTTP interface", () => {
  it("lists six seeded conversations and the prompt-template registry", async () => {
    const app = createTestApp();

    const [conversations, prompts] = await Promise.all([
      request(app).get("/api/chat/conversations"),
      request(app).get("/api/chat/prompts"),
    ]);

    expect(conversations.status).toBe(200);
    expect(conversations.body.data).toHaveLength(6);
    expect(conversations.body.data.some((item: { status: string }) => item.status === "error")).toBe(true);
    expect(prompts.status).toBe(200);
    expect(prompts.body.data.map((item: { id: string }) => item.id)).toEqual(["answer", "draft", "plan"]);
  });

  it("creates an empty conversation, streams a complete answer, generates a title, and persists usage", async () => {
    const app = createTestApp();
    const created = await request(app).post("/api/chat/conversations").send({});

    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ title: "New conversation", status: "empty", messages: [] });

    const streamed = await request(app)
      .post(`/api/chat/conversations/${created.body.data.id}/messages`)
      .send({ content: "Explain why deterministic fixtures make demos trustworthy.", promptTemplateId: "answer" });
    const streamedEvents = events(streamed.text);

    expect(streamed.status).toBe(200);
    expect(streamed.headers["content-type"]).toContain("text/event-stream");
    expect(streamedEvents.map((event) => event.event)).toEqual([
      "status",
      "status",
      "delta",
      "delta",
      "delta",
      "complete",
    ]);
    expect(streamedEvents.at(-1)?.data).toMatchObject({ status: "complete" });

    const persisted = await request(app).get(`/api/chat/conversations/${created.body.data.id}`);
    expect(persisted.body.data.title).toBe("Explain why deterministic fixtures make");
    expect(persisted.body.data.messages).toHaveLength(2);
    expect(persisted.body.data.messages[1].content).toContain("deterministic fixtures");
    expect(persisted.body.data.usage.totalTokens).toBeGreaterThan(0);
  });

  it("cancels an active stream and persists the stopped state", async () => {
    const app = createTestApp(25);
    const created = await request(app).post("/api/chat/conversations").send({});
    const id = created.body.data.id as string;

    const streamPromise = request(app)
      .post(`/api/chat/conversations/${id}/messages`)
      .send({ content: "fixture:slow cancellation should be durable" })
      .then((response) => response);
    await new Promise((resolve) => setTimeout(resolve, 35));
    const stopped = await request(app).post(`/api/chat/conversations/${id}/stop`).send({});
    const stream = await streamPromise;

    expect(stopped.status).toBe(200);
    expect(stopped.body.data.status).toBe("stopped");
    expect(events(stream.text).at(-1)).toMatchObject({ event: "stopped", data: { status: "stopped" } });
    const persisted = await request(app).get(`/api/chat/conversations/${id}`);
    expect(persisted.body.data.status).toBe("stopped");
  });

  it("surfaces deterministic rate limits and provider errors as recoverable stream events", async () => {
    const app = createTestApp();
    const rateLimited = await request(app).post("/api/chat/conversations").send({});
    const failed = await request(app).post("/api/chat/conversations").send({});

    const rateStream = await request(app)
      .post(`/api/chat/conversations/${rateLimited.body.data.id}/messages`)
      .send({ content: "fixture:rate-limit" });
    const errorStream = await request(app)
      .post(`/api/chat/conversations/${failed.body.data.id}/messages`)
      .send({ content: "fixture:provider-error" });

    expect(events(rateStream.text).at(-1)).toMatchObject({
      event: "error",
      data: { code: "RATE_LIMITED", status: "rate_limited" },
    });
    expect(events(errorStream.text).at(-1)).toMatchObject({
      event: "error",
      data: { code: "PROVIDER_ERROR", status: "error" },
    });
  });

  it("regenerates the last answer and sends only bounded history to the provider", async () => {
    let observedHistory = 0;
    const provider = createFakeChatProvider({
      onRequest(request) {
        observedHistory = request.messages.length;
      },
    });
    const longConversation = structuredClone(conversationsFixture[0]!);
    longConversation.messages = Array.from({ length: 26 }, (_, index) => ({
      id: `message-${index}`,
      role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: `Bounded context message ${index}`,
      createdAt: new Date(Date.UTC(2026, 8, 3, 8, 0, index)).toISOString(),
    }));
    const app = createApp({
      notes: createMemoryNoteRepository(notesFixture),
      conversations: createMemoryChatRepository([longConversation]),
      chatProvider: provider,
    });

    const regenerated = await request(app)
      .post(`/api/chat/conversations/${longConversation.id}/regenerate`)
      .send({ promptTemplateId: "draft" });

    expect(events(regenerated.text).at(-1)?.event).toBe("complete");
    expect(observedHistory).toBe(20);
    const persisted = await request(app).get(`/api/chat/conversations/${longConversation.id}`);
    expect(persisted.body.data.messages).toHaveLength(26);
    expect(persisted.body.data.status).toBe("complete");
  });
});
