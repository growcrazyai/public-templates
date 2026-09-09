import { createServer } from "node:http";

import request from "supertest";
import WebSocket from "ws";
import { afterEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { attachLiveWebSocket } from "../src/live/socket.js";
import { createMemoryLiveRepository } from "../src/live/repository.js";
import { createLiveService } from "../src/live/service.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { liveFixture } from "../src/seed/live-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

const servers: Array<ReturnType<typeof createServer>> = [];
const clients: WebSocket[] = [];
const sessions = { "67a000000000000000000001": "threadspace-ada-demo", "67a000000000000000000002": "threadspace-lin-demo" } as const;
afterEach(async () => {
  for (const client of clients.splice(0)) client.terminate();
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
});

function testRuntime() {
  const live = createLiveService(createMemoryLiveRepository(liveFixture), { staleAfterMs: 5_000 });
  const app = createApp({ notes: createMemoryNoteRepository(notesFixture), live });
  return { live, app };
}

describe("live collaboration HTTP interface", () => {
  it("lists two projects and eight notes through authorized membership", async () => {
    const { app } = testRuntime();
    const projects = await request(app).get("/api/live/projects").set("authorization", "Bearer threadspace-ada-demo");
    const notes = await request(app)
      .get(`/api/live/projects/${liveFixture.projects[0]!.id}/notes`)
      .set("authorization", "Bearer threadspace-ada-demo");

    expect(projects.status).toBe(200);
    expect(projects.body.data).toHaveLength(2);
    expect(notes.status).toBe(200);
    expect(notes.body.data).toHaveLength(4);
    expect(liveFixture.notes).toHaveLength(8);
  });

  it("issues a short-lived room token with the member permission and rejects revoked access", async () => {
    const { app } = testRuntime();
    const project = liveFixture.projects[1]!;
    const note = liveFixture.notes.find((item) => item.projectId === project.id)!;
    const viewer = liveFixture.users[1]!;

    const token = await request(app)
      .post("/api/live/channel-token")
      .set("authorization", "Bearer threadspace-lin-demo")
      .send({ projectId: project.id, noteId: note.id });
    expect(token.status).toBe(201);
    expect(token.body.data).toMatchObject({ permission: "viewer", expiresInSeconds: 300 });

    const revoked = await request(app)
      .post(`/api/live/projects/${project.id}/members/${viewer.id}/revoke`)
      .set("authorization", "Bearer threadspace-ada-demo")
      .send({});
    expect(revoked.status).toBe(200);
    expect(revoked.body.data.status).toBe("revoked");

    const denied = await request(app)
      .post("/api/live/channel-token")
      .set("authorization", "Bearer threadspace-lin-demo")
      .set("x-request-id", "req-revoked-live")
      .send({ projectId: project.id, noteId: note.id });
    expect(denied.status).toBe(403);
    expect(denied.body.error).toMatchObject({ code: "ROOM_ACCESS_REVOKED", requestId: "req-revoked-live" });
  });
});

describe("self-hosted WebSocket room", () => {
  it("broadcasts presence, typing, persisted edits, stale conflicts, resume, and revocation to two clients", async () => {
    const { app, live } = testRuntime();
    const server = createServer(app);
    servers.push(server);
    attachLiveWebSocket(server, live);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected an assigned TCP port");
    const httpBase = `http://127.0.0.1:${address.port}`;
    const wsBase = `ws://127.0.0.1:${address.port}`;
    const project = liveFixture.projects[0]!;
    const note = liveFixture.notes.find((item) => item.projectId === project.id)!;
    const [ada, lin] = liveFixture.users;

    const adaToken = await issueToken(httpBase, ada!.id, project.id, note.id);
    const linToken = await issueToken(httpBase, lin!.id, project.id, note.id);
    const adaSocket = new WebSocket(`${wsBase}/live?token=${adaToken}`);
    const linSocket = new WebSocket(`${wsBase}/live?token=${linToken}`);
    clients.push(adaSocket, linSocket);
    const adaMessages = collect(adaSocket);
    const linMessages = collect(linSocket);
    await Promise.all([opened(adaSocket), opened(linSocket)]);

    expect((await nextType(adaMessages, "snapshot")).note.revision).toBe(1);
    expect((await nextType(linMessages, "snapshot")).permission).toBe("editor");
    expect((await nextPresenceCount(adaMessages, 2)).participants).toHaveLength(2);

    linSocket.send(JSON.stringify({ type: "typing", active: true }));
    expect(await nextType(adaMessages, "typing")).toMatchObject({ user: { id: lin!.id }, active: true });

    adaSocket.send(JSON.stringify({ type: "edit", content: "The launch note now has a shared decision.", revision: 1 }));
    const saved = await nextType(adaMessages, "note.updated");
    expect(saved.note).toMatchObject({ revision: 2, content: "The launch note now has a shared decision." });
    expect((await nextType(linMessages, "note.updated")).note.revision).toBe(2);

    linSocket.send(JSON.stringify({ type: "edit", content: "A stale competing version.", revision: 1 }));
    expect(await nextType(linMessages, "conflict")).toMatchObject({ note: { revision: 2 }, attemptedRevision: 1 });

    const linClosed = closed(linSocket);
    linSocket.close();
    await linClosed;
    const resumedToken = await issueToken(httpBase, lin!.id, project.id, note.id);
    const resumed = new WebSocket(`${wsBase}/live?token=${resumedToken}&resume=2`);
    clients.push(resumed);
    const resumedMessages = collect(resumed);
    await opened(resumed);
    expect(await nextType(resumedMessages, "snapshot")).toMatchObject({ resumedFrom: 2, note: { revision: 2 } });

    const resumedClosed = closed(resumed);
    const revoked = await fetch(`${httpBase}/api/live/projects/${project.id}/members/${lin!.id}/revoke`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer threadspace-ada-demo" },
      body: "{}",
    });
    expect(revoked.status).toBe(200);
    expect(await nextType(resumedMessages, "access.revoked")).toMatchObject({ userId: lin!.id });
    expect((await resumedClosed).code).toBe(4003);

    adaSocket.close();
  });
});

async function issueToken(base: string, userId: string, projectId: string, noteId: string): Promise<string> {
  const response = await fetch(`${base}/api/live/channel-token`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${sessions[userId as keyof typeof sessions]}` },
    body: JSON.stringify({ projectId, noteId }),
  });
  return (await response.json()).data.token as string;
}

function opened(socket: WebSocket): Promise<void> {
  if (socket.readyState === WebSocket.OPEN) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timeout);
      socket.off("open", onOpen);
      socket.off("error", onError);
      if (error) reject(error); else resolve();
    };
    const onOpen = () => finish();
    const onError = (error: Error) => finish(error);
    const timeout = setTimeout(() => finish(new Error("Timed out opening WebSocket")), 2_000);
    socket.once("open", onOpen);
    socket.once("error", onError);
    if (socket.readyState === WebSocket.OPEN) finish();
  });
}

function closed(socket: WebSocket): Promise<{ code: number; reason: string }> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off("close", onClose);
      reject(new Error("Timed out closing WebSocket"));
    }, 2_000);
    const onClose = (code: number, reason: Buffer) => {
      clearTimeout(timeout);
      resolve({ code, reason: reason.toString() });
    };
    socket.once("close", onClose);
  });
}

function collect(socket: WebSocket) {
  const queue: unknown[] = [];
  const waiters: Array<(value: unknown) => void> = [];
  socket.on("message", (data) => {
    const value = JSON.parse(data.toString()) as unknown;
    const waiter = waiters.shift();
    if (waiter) waiter(value); else queue.push(value);
  });
  return { queue, waiters };
}

async function nextType(messages: ReturnType<typeof collect>, type: string): Promise<any> {
  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline) {
    const message = messages.queue.shift() ?? await waitForMessage(messages);
    if ((message as { type?: string } | undefined)?.type === type) return message;
  }
  throw new Error(`Timed out waiting for ${type}`);
}

function waitForMessage(messages: ReturnType<typeof collect>): Promise<unknown> {
  return new Promise((resolve) => {
    let settled = false;
    const waiter = (value: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(value);
    };
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      const index = messages.waiters.indexOf(waiter);
      if (index >= 0) messages.waiters.splice(index, 1);
      resolve(undefined);
    }, 20);
    messages.waiters.push(waiter);
  });
}

async function nextPresenceCount(messages: ReturnType<typeof collect>, count: number): Promise<any> {
  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline) {
    const message = await nextType(messages, "presence");
    if (message.participants.length === count) return message;
  }
  throw new Error(`Timed out waiting for ${count} participants`);
}
