import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl } from "./helpers.ts";

test("search endpoint queries the insight collection over the wire", async () => {
  const response = await fetch(new URL("/api/search?q=positioning", baseUrl));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as { query: string; results: { slug: string }[] };
  assert.equal(payload.query, "positioning");
  assert.ok(payload.results.some(({ slug }) => slug === "what-positioning-needs-to-decide"));
});

test("contact endpoint validates, stores, and confirms a quote request", async () => {
  const before = (await (await fetch(new URL("/api/contact", baseUrl))).json()) as { storedRequests: number };
  const invalid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ name: "M", email: "bad", message: "short", website: "" }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(invalid.headers.get("location") ?? "", /status=validation-error/);

  const valid = await fetch(new URL("/api/contact", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({
      name: "Mara Vale",
      email: "mara@example.com",
      organization: "Harbour Room",
      service: "identity-system",
      budgetBand: "30-60k",
      timeline: "this-quarter",
      message: "We need a year-round identity for a changing programme.",
      website: "",
    }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.match(valid.headers.get("location") ?? "", /^\/contact\/\?status=success&reference=NF-\d{4}$/);
  const after = (await (await fetch(new URL("/api/contact", baseUrl))).json()) as { storedRequests: number };
  assert.equal(after.storedRequests, before.storedRequests + 1);
});

test("newsletter endpoint revalidates and uses 303 PRG", async () => {
  const invalid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "bad", website: "" }),
    redirect: "manual",
  });
  assert.equal(invalid.status, 303);
  assert.match(invalid.headers.get("location") ?? "", /newsletter-validation-error/);
  const valid = await fetch(new URL("/api/newsletter", baseUrl), {
    method: "POST",
    headers: { origin: baseUrl },
    body: new URLSearchParams({ email: "reader@example.com", website: "" }),
    redirect: "manual",
  });
  assert.equal(valid.status, 303);
  assert.match(valid.headers.get("location") ?? "", /newsletter-success/);
});
