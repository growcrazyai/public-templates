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

test("all documentation is ordered, navigable, and answer-oriented", async () => {
  const routes = (await publicHtmlRoutes()).filter((route) =>
    route.startsWith("/docs/"),
  );
  assert.equal(routes.length, 18);
  for (const route of routes) {
    const html = await (await fetch(new URL(route, baseUrl))).text();
    assert.match(html, /class="summary"/, route);
    assert.match(html, /Documentation/, route);
    assert.match(html, /In this article/, route);
    assert.match(html, /Previous|Next/, route);
  }
});

test("reference and troubleshooting pages mount their rich semantics", async () => {
  const reference = await (
    await fetch(new URL("/docs/reference/api-basics/", baseUrl))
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
    assert.match(reference, new RegExp(marker));

  const trouble = await (
    await fetch(new URL("/docs/troubleshooting/sign-in/", baseUrl))
  ).text();
  assert.match(trouble, /"@type":"FAQPage"/);
  assert.equal((trouble.match(/"@type":"Question"/g) ?? []).length, 2);
  assert.match(trouble, /Related questions/);
});

test("home indexes all four sections and changelog exposes six entries", async () => {
  const home = await (await fetch(new URL("/", baseUrl))).text();
  for (const section of [
    "getting-started",
    "guides",
    "reference",
    "troubleshooting",
  ])
    assert.match(home, new RegExp(`id="${section}"`));
  assert.equal((home.match(/data-doc-link/g) ?? []).length, 18);

  const changelog = await (await fetch(new URL("/changelog/", baseUrl))).text();
  assert.equal((changelog.match(/<article id=/g) ?? []).length, 6);
  assert.match(changelog, /Import preview with row-level corrections/);
});
