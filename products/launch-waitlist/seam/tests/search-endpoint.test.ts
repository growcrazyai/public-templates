import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=handoff", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string }[];
  };
  assert.equal(payload.query, "handoff");
  assert.ok(
    payload.results.some(
      ({ slug }) => slug === "what-a-good-shift-handoff-carries",
    ),
  );
});

test("contact endpoint revalidates and uses 303 PRG", async () => {
  const invalid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({
      name: "M",
      email: "bad",
      subject: "Hi",
      message: "short",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(
    invalid.headers.get("location") ?? "",
    /status=validation-error/,
  );
  const valid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({
      name: "Samira Holt",
      email: "samira@daymark.example",
      subject: "A recurring handoff",
      message: "The same handoff loses its context every week.",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.equal(valid.headers.get("location"), "/contact/?status=success");
});

test("waitlist endpoint stores one signup, reports its count, and keeps duplicates idempotent", async () => {
  const initial = await (await fetch(new URL("/api/waitlist", baseUrl))).json();
  assert.equal(initial.count, 12);
  const invalid = await fetch(new URL("/api/waitlist", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "bad", website: "" }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(
    invalid.headers.get("location") ?? "",
    /waitlist-validation-error/,
  );
  const valid = await fetch(new URL("/api/waitlist", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "pilot.crew@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.equal(
    valid.headers.get("location"),
    "/waitlist/confirmed/?joined=new",
  );
  assert.equal(
    (await (await fetch(new URL("/api/waitlist", baseUrl))).json()).count,
    13,
  );
  const duplicate = await fetch(new URL("/api/waitlist", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "PILOT.CREW@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(
    duplicate.headers.get("location"),
    "/waitlist/confirmed/?joined=existing",
  );
  assert.equal(
    (await (await fetch(new URL("/api/waitlist", baseUrl))).json()).count,
    13,
  );
  const confirmation = await fetch(
    new URL("/waitlist/confirmed/?joined=new", baseUrl),
  );
  assert.match(await confirmation.text(), /data-waitlist-count="13"/);
});
