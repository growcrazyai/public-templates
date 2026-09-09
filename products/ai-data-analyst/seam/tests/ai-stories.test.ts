import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

function answerEvent(source: string) {
  const events = source.split("\n\n").filter((block) => block.startsWith("event: answer"));
  const data = events.at(-1)?.split("\n").find((line) => line.startsWith("data: "))?.slice(6);
  assert.ok(data, "stream must finish with a persisted answer event");
  return JSON.parse(data);
}

async function ask(question: string) {
  return fetch(`${base}/api/ask`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question }),
  });
}

test("question traverses glossary similarity, aggregate query, streaming narrative, and persistence", async () => {
  const seeded = await fetch(`${base}/api/ask`).then((response) => response.json());
  assert.equal(seeded.data.length, 8);
  assert.deepEqual(
    seeded.data.map((answer: { id: string }) => answer.id).sort(),
    Array.from({ length: 8 }, (_, index) => `ask-${String(index + 1).padStart(3, "0")}`),
  );

  const response = await ask("What is total revenue?");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/event-stream/);
  const stream = await response.text();
  assert.match(stream, /event: status\ndata: \{"state":"grounding"/);
  assert.match(stream, /event: token/);
  const answer = answerEvent(stream);
  assert.equal(answer.status, "complete");
  assert.equal(answer.queryText, "SELECT SUM(value) FROM events");
  assert.equal(answer.data.length, 1);
  assert.ok(answer.data[0].value > 0);
  assert.equal(answer.citations.length, 2);
  assert.ok(answer.citations.every((citation: { glossaryId: string; similarity: number }) => citation.glossaryId.startsWith("glossary-") && citation.similarity >= 0));
  assert.ok(answer.citations.some((citation: { measure: string }) => citation.measure === "SUM(events.value)"));

  const persisted = await fetch(`${base}/api/ask/${answer.id}`).then((item) => item.json());
  assert.deepEqual(persisted.data, answer);
});

test("unanswerable, provider error, and retry inputs stay explicit", async () => {
  const unknown = await ask("What colour is the office wall?");
  const unanswerable = answerEvent(await unknown.text());
  assert.equal(unanswerable.status, "unanswerable");
  assert.equal(unanswerable.queryText, "No query ran: no supported glossary measure resolved.");
  assert.deepEqual(unanswerable.data, []);
  assert.deepEqual(unanswerable.citations, []);

  const retryQuestion = "simulate provider error for revenue";
  const failure = await ask(retryQuestion);
  assert.equal(failure.status, 503);
  const payload = await failure.json();
  assert.equal(payload.error.code, "provider_error");
  assert.equal(typeof payload.error.requestId, "string");

  const retry = await ask(retryQuestion);
  const recovered = answerEvent(await retry.text());
  assert.equal(recovered.status, "complete");
  assert.equal(recovered.chartType, "metric");
  assert.equal(recovered.queryText, "SELECT SUM(value) FROM events");

  const category = await ask("How many events were recorded by category?");
  const categoryAnswer = answerEvent(await category.text());
  assert.equal(categoryAnswer.chartType, "bar");
  assert.equal(categoryAnswer.data.length, 4);

  const history = await fetch(`${base}/api/ask`).then((response) => response.json());
  assert.equal(history.data.length, 12);
  assert.ok(history.data.some((answer: { status: string }) => answer.status === "unanswerable"));
});
