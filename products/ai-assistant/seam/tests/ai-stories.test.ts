import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

async function request(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers },
  });
}

async function createConversation(): Promise<string> {
  const response = await request("/api/chat/conversations", { method: "POST", body: "{}" });
  expect(response.status).toBe(201);
  return (await response.json()).data.id as string;
}

function parseEvents(body: string): Array<{ event: string; data: Record<string, unknown> }> {
  return body.trim().split("\n\n").map((block) => {
    const [eventLine, dataLine] = block.split("\n");
    return {
      event: eventLine!.slice("event: ".length),
      data: JSON.parse(dataLine!.slice("data: ".length)) as Record<string, unknown>,
    };
  });
}

test("chat persists a titled, metered answer streamed over the public interface", async () => {
  const seeded = await request("/api/chat/conversations");
  expect(seeded.status).toBe(200);
  expect((await seeded.json()).data).toHaveLength(6);

  const id = await createConversation();
  const stream = await request(`/api/chat/conversations/${id}/messages`, {
    method: "POST",
    body: JSON.stringify({ content: "Explain the value of a contract-first seam.", promptTemplateId: "answer" }),
    headers: { accept: "text/event-stream" },
  });
  const events = parseEvents(await stream.text());
  expect(events.map((event) => event.event)).toEqual(["status", "status", "delta", "delta", "delta", "complete"]);

  const persisted = await request(`/api/chat/conversations/${id}`);
  const conversation = (await persisted.json()).data;
  expect(conversation).toMatchObject({ title: "Explain the value of a", status: "complete" });
  expect(conversation.messages).toHaveLength(2);
  expect(conversation.usage.totalTokens).toBeGreaterThan(0);

  const retry = await request(`/api/chat/conversations/${id}/regenerate`, {
    method: "POST",
    body: JSON.stringify({ promptTemplateId: "draft" }),
    headers: { accept: "text/event-stream" },
  });
  expect(parseEvents(await retry.text()).at(-1)?.event).toBe("complete");
  expect((await (await request(`/api/chat/conversations/${id}`)).json()).data.messages).toHaveLength(2);
});

test("chat cancellation and provider failures are durable, recoverable states", async () => {
  const stoppedId = await createConversation();
  const activeStream = await request(`/api/chat/conversations/${stoppedId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content: "fixture:slow keep this stream open" }),
    headers: { accept: "text/event-stream" },
  });
  const stopped = await request(`/api/chat/conversations/${stoppedId}/stop`, { method: "POST", body: "{}" });
  expect((await stopped.json()).data.status).toBe("stopped");
  expect(parseEvents(await activeStream.text()).at(-1)).toMatchObject({ event: "stopped", data: { status: "stopped" } });

  for (const [prompt, expected] of [["fixture:rate-limit", "rate_limited"], ["fixture:provider-error", "error"]] as const) {
    const id = await createConversation();
    const response = await request(`/api/chat/conversations/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ content: prompt }),
      headers: { accept: "text/event-stream" },
    });
    expect(parseEvents(await response.text()).at(-1)).toMatchObject({ event: "error", data: { status: expected } });
    expect((await (await request(`/api/chat/conversations/${id}`)).json()).data.status).toBe(expected);
  }
});
