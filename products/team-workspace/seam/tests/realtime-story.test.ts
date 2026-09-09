import WebSocket from "ws";
import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");
const socketBase = baseUrl.replace(/^http/, "ws");
const ada = "67a000000000000000000001";
const lin = "67a000000000000000000002";
const sessions = { [ada]: "threadspace-ada-demo", [lin]: "threadspace-lin-demo" } as const;

test("two authorized clients share, conflict, resume, and lose a room over the public wire", async () => {
  const projects = await json("/api/live/projects", ada);
  expect(projects.data).toHaveLength(2);
  const projectId = projects.data[0].id as string;
  const notes = await json(`/api/live/projects/${projectId}/notes`, ada);
  expect(notes.data).toHaveLength(4);
  const noteId = notes.data[0].id as string;

  const sockets: WebSocket[] = [];
  try {
    const [firstToken, secondToken] = await Promise.all([
      token(ada, projectId, noteId),
      token(lin, projectId, noteId),
    ]);
    const first = new WebSocket(`${socketBase}/live?token=${firstToken}`);
    const firstMessages = collect(first);
    const firstOpening = opened(first);
    const second = new WebSocket(`${socketBase}/live?token=${secondToken}`);
    const secondMessages = collect(second);
    const secondOpening = opened(second);
    sockets.push(first, second);
    await Promise.all([firstOpening, secondOpening]);
    expect((await next(firstMessages, "snapshot")).note.revision).toBe(1);
    expect((await next(secondMessages, "snapshot")).permission).toBe("editor");

    second.send(JSON.stringify({ type: "typing", active: true }));
    expect(await next(firstMessages, "typing")).toMatchObject({ user: { id: lin }, active: true });
    first.send(JSON.stringify({ type: "edit", content: "A decision saved by both sides of the seam.", revision: 1 }));
    expect((await next(firstMessages, "note.updated")).note.revision).toBe(2);
    expect((await next(secondMessages, "note.updated")).note.content).toContain("both sides");

    second.send(JSON.stringify({ type: "edit", content: "Stale competing copy.", revision: 1 }));
    expect(await next(secondMessages, "conflict")).toMatchObject({ attemptedRevision: 1, note: { revision: 2 } });
    const secondClosed = closed(second);
    second.close();
    await secondClosed;

    const resumed = new WebSocket(`${socketBase}/live?token=${await token(lin, projectId, noteId)}&resume=2`);
    sockets.push(resumed);
    const resumedMessages = collect(resumed);
    await opened(resumed);
    expect(await next(resumedMessages, "snapshot")).toMatchObject({ resumedFrom: 2, note: { revision: 2 } });
    const closePromise = closed(resumed);
    const revoked = await fetch(new URL(`/api/live/projects/${projectId}/members/${lin}/revoke`, baseUrl), { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer threadspace-ada-demo" }, body: "{}" });
    expect(revoked.status).toBe(200);
    expect(await next(resumedMessages, "access.revoked")).toMatchObject({ userId: lin });
    expect((await closePromise).code).toBe(4003);
  } finally {
    for (const socket of sockets) socket.terminate();
  }
}, 15_000);

async function json(path: string, userId: string) {
  const response = await fetch(new URL(path, baseUrl), { headers: { authorization: `Bearer ${sessions[userId as keyof typeof sessions]}` } });
  expect(response.status).toBe(200);
  return response.json() as Promise<any>;
}

async function token(userId: string, projectId: string, noteId: string): Promise<string> {
  const response = await fetch(new URL("/api/live/channel-token", baseUrl), { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${sessions[userId as keyof typeof sessions]}` }, body: JSON.stringify({ projectId, noteId }) });
  expect(response.status).toBe(201);
  return (await response.json()).data.token;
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

function closed(socket: WebSocket): Promise<{ code: number }> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off("close", onClose);
      reject(new Error("Timed out closing WebSocket"));
    }, 2_000);
    const onClose = (code: number) => {
      clearTimeout(timeout);
      resolve({ code });
    };
    socket.once("close", onClose);
  });
}
function collect(socket: WebSocket) {
  const queue: unknown[] = [];
  const waiters: Array<(value: unknown) => void> = [];
  socket.on("message", (raw) => { const message = JSON.parse(raw.toString()); const waiter = waiters.shift(); if (waiter) waiter(message); else queue.push(message); });
  return { queue, waiters };
}
async function next(messages: ReturnType<typeof collect>, type: string): Promise<any> {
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
