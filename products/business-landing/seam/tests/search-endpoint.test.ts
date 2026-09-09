import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=finish", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string }[];
  };
  assert.equal(payload.query, "finish");
  assert.ok(
    payload.results.some(({ slug }) => slug === "how-to-clean-oiled-timber"),
  );
});

test("contact endpoint revalidates and uses 303 PRG", async () => {
  const invalid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({
      name: "M",
      email: "bad",
      phone: "",
      serviceInterest: "unknown",
      preferredContact: "phone",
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
  const before = await fetch(new URL("/api/contact", baseUrl));
  assert.equal(before.status, 200);
  assert.deepEqual(await before.json(), { count: 0 });
  const valid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({
      name: "Helen Price",
      email: "helen@example.com",
      phone: "",
      serviceInterest: "fitted-storage",
      preferredContact: "email",
      message: "We need shelves and a low cabinet fitted into one alcove.",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.equal(
    valid.headers.get("location"),
    "/contact/confirmed/?reference=ENQ-0001",
  );
  const after = await fetch(new URL("/api/contact", baseUrl));
  assert.deepEqual(await after.json(), { count: 1 });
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
