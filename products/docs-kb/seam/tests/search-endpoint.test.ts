import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries docs and retains section metadata over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=import", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    query: string;
    results: { slug: string; sectionTitle: string; href: string }[];
  };
  assert.equal(payload.query, "import");
  assert.ok(
    payload.results.some(
      ({ slug, sectionTitle, href }) =>
        slug === "guides/import-records" &&
        sectionTitle === "Guides" &&
        href === "/docs/guides/import-records/",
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
  const invalid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "bad", website: "" }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(
    invalid.headers.get("location") ?? "",
    /\/changelog\/\?newsletter=newsletter-validation-error/,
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
    /\/changelog\/\?newsletter=newsletter-success/,
  );
});
