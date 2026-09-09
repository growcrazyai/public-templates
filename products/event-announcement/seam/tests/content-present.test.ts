import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl, publicHtmlRoutes } from "./helpers.ts";

test("authored HTML carries landmarks, metadata, and no placeholder copy", async () => {
  for (const route of await publicHtmlRoutes()) {
    const html = await (await fetch(new URL(route, baseUrl))).text();
    assert.match(html, /<main[^>]+id="main-content"/, route);
    assert.match(html, /<meta name="description" content="[^"]{30,}"/, route);
    assert.doesNotMatch(
      html,
      /lorem ipsum|coming soon|placeholder (?:copy|text)/i,
      route,
    );
  }
});

test("the event page mounts the exact programme, people, place, and event data", async () => {
  const html = await (await fetch(new URL("/", baseUrl))).text();
  assert.equal((html.match(/data-session=/g) ?? []).length, 8);
  assert.equal((html.match(/data-speaker=/g) ?? []).length, 6);
  for (const proof of [
    "12 November 2026",
    "The Briggait",
    "2 places remain",
    "Decisions Under Constraint",
    "Field Clinic — The Handover Is the Work",
    "Mina Cole",
    "Jonah Reed",
    "Glasgow Central",
    "What does a place cost?",
  ])
    assert.match(html, new RegExp(proof));
  assert.match(html, /"@type":"Event"/);
  assert.match(html, /"price":"0"/);
  assert.match(html, /href="\/event\.ics"/);
});

test("long-form event update exercises structured editorial content", async () => {
  const html = await (
    await fetch(new URL("/articles/why-lattice-day-is-one-day/", baseUrl))
  ).text();
  for (const marker of [
    "<h2",
    "<h3",
    "<pre",
    "<table",
    "<blockquote",
    'class="callout"',
    "data-footnote-ref",
  ])
    assert.match(html, new RegExp(marker));
  assert.match(html, /In brief/);
  assert.match(html, /application\/ld\+json/);
});
