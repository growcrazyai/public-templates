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

test("long-form note exercises structured editorial content", async () => {
  for (const route of [
    "/articles/reading-the-river/",
    "/articles/the-room-after-closing/",
  ]) {
    const html = await (await fetch(new URL(route, baseUrl))).text();
    for (const marker of [
      "<h2",
      "<h3",
      "<pre",
      "<table",
      "<blockquote",
      'class="callout"',
      "data-footnote-ref",
    ])
      assert.match(html, new RegExp(marker), route);
    assert.match(html, /In brief/, route);
    assert.match(html, /application\/ld\+json/, route);
  }
});

test("publication home, issues, and author pages expose the seeded editorial model", async () => {
  const home = await (await fetch(new URL("/", baseUrl))).text();
  assert.match(home, /Common Measure/);
  assert.match(home, /All fourteen articles/);
  const issues = await (
    await fetch(new URL("/newsletter/", baseUrl))
  ).text();
  assert.equal((issues.match(/<article\b/g) ?? []).length, 3);
  assert.match(issues, /Issue 03/);
  for (const author of ["mara-vale", "ilan-osei"]) {
    const html = await (
      await fetch(new URL(`/authors/${author}/`, baseUrl))
    ).text();
    assert.match(html, /Writing by/);
    assert.match(html, /<article/);
  }
});
