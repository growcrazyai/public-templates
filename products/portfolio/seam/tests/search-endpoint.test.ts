import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=template", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string }[];
  };
  assert.equal(payload.query, "template");
  assert.ok(
    payload.results.some(
      ({ slug }) => slug === "when-a-template-should-disappear",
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
      projectType: "unknown",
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
      projectType: "identity",
      subject: "A new public room",
      message: "We need an identity and wayfinding system for a shared room.",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.match(
    valid.headers.get("location") ?? "",
    /^\/contact\/\?status=success&reference=SR-0001$/,
  );
  const count = await (await fetch(new URL("/api/contact", baseUrl))).json();
  assert.deepEqual(count, { count: 1 });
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
    /\/articles\/\?newsletter=newsletter-validation-error/,
  );
  const valid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "reader@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.match(
    valid.headers.get("location") ?? "",
    /\/articles\/\?newsletter=newsletter-success/,
  );
});
