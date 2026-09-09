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

test("long-form launch note exercises structured editorial content", async () => {
  const html = await (
    await fetch(
      new URL("/articles/what-a-good-shift-handoff-carries/", baseUrl),
    )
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
