import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=repair", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string }[];
  };
  assert.equal(payload.query, "repair");
  assert.ok(payload.results.some(({ slug }) => slug === "maps-for-repair"));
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
      name: "Mara Vale",
      email: "mara@example.com",
      subject: "A recurring handoff",
      message: "The same handoff loses its context every week.",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.equal(valid.headers.get("location"), "/contact/?status=success");
});

test("newsletter endpoint revalidates and uses 303 PRG", async () => {
  const before = await fetch(new URL("/api/newsletter", baseUrl));
  assert.deepEqual(await before.json(), { count: 0 });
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
  assert.equal(
    valid.headers.get("location"),
    "/newsletter/confirmed/?joined=new",
  );
  const duplicate = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "READER@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(
    duplicate.headers.get("location"),
    "/newsletter/confirmed/?joined=existing",
  );
  const newConfirmation = await fetch(
    new URL("/newsletter/confirmed/?joined=new", baseUrl),
  );
  assert.match(await newConfirmation.text(), /place in the next issue is saved/);
  const existingConfirmation = await fetch(
    new URL("/newsletter/confirmed/?joined=existing", baseUrl),
  );
  assert.match(await existingConfirmation.text(), /already among the readers/);
  const after = await fetch(new URL("/api/newsletter", baseUrl));
  assert.deepEqual(await after.json(), { count: 1 });
});
