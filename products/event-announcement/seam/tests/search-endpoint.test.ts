import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the event update collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=Briggait", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string }[];
  };
  assert.equal(payload.query, "Briggait");
  assert.ok(
    payload.results.some(({ slug }) => slug === "getting-to-the-briggait"),
  );
});

async function postRsvp(values: Record<string, string>) {
  return fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams(values),
    redirect: "manual",
  });
}

test("RSVP endpoint validates, confirms final seats, deduplicates, and reaches full", async () => {
  const initial = (await (
    await fetch(new URL("/api/contact", baseUrl))
  ).json()) as {
    remaining: number;
    storedRsvps: number;
  };
  assert.equal(initial.remaining, 2);

  const invalid = await postRsvp({
    name: "M",
    email: "bad",
    attendance: "elsewhere",
    website: "",
  });
  assert.equal(invalid.status, 303);
  assert.match(invalid.headers.get("location") ?? "", /rsvp=validation-error/);

  const first = await postRsvp({
    name: "Ari Bell",
    email: "ari@example.com",
    attendance: "in-person",
    accessNeeds: "Step-free route, please.",
    website: "",
  });
  assert.equal(first.status, 303);
  assert.match(
    first.headers.get("location") ?? "",
    /rsvp=success&reference=LD-0119/,
  );

  const duplicate = await postRsvp({
    name: "Ari Bell",
    email: "ARI@example.com",
    attendance: "in-person",
    accessNeeds: "",
    website: "",
  });
  assert.match(duplicate.headers.get("location") ?? "", /existing=true/);
  assert.equal(
    (await (await fetch(new URL("/api/contact", baseUrl))).json()).remaining,
    1,
  );

  const finalSeat = await postRsvp({
    name: "Bea Moss",
    email: "bea@example.com",
    attendance: "in-person",
    accessNeeds: "Vegetarian lunch.",
    website: "",
  });
  assert.match(finalSeat.headers.get("location") ?? "", /reference=LD-0120/);
  assert.equal(
    (await (await fetch(new URL("/api/contact", baseUrl))).json()).remaining,
    0,
  );

  const full = await postRsvp({
    name: "Cal Noor",
    email: "cal@example.com",
    attendance: "in-person",
    accessNeeds: "",
    website: "",
  });
  assert.equal(full.headers.get("location"), "/?rsvp=full#rsvp");

  const livestream = await postRsvp({
    name: "Cal Noor",
    email: "cal@example.com",
    attendance: "livestream",
    accessNeeds: "Captions, please.",
    website: "",
  });
  assert.match(livestream.headers.get("location") ?? "", /rsvp=success/);
  const final = await (await fetch(new URL("/api/contact", baseUrl))).json();
  assert.equal(final.remaining, 0);
  assert.equal(final.storedRsvps, initial.storedRsvps + 3);
});

test("newsletter endpoint revalidates and uses 303 PRG", async () => {
  const invalid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "bad", website: "" }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(
    invalid.headers.get("location") ?? "",
    /newsletter-validation-error/,
  );
  const valid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "reader@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.match(valid.headers.get("location") ?? "", /newsletter-success/);
});
