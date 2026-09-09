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

test("long-form studio note exercises structured editorial content", async () => {
  const html = await (
    await fetch(
      new URL("/articles/reading-the-room-before-drawing-the-sign/", baseUrl),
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

test("project archive mounts eight cases, rich galleries, and missing media", async () => {
  const archive = await (await fetch(new URL("/work/", baseUrl))).text();
  assert.equal((archive.match(/href="\/work\/[^"/]+\//g) ?? []).length, 8);

  const rich = await (
    await fetch(new URL("/work/assembly-atlas/", baseUrl))
  ).text();
  assert.match(rich, /"@type":"CreativeWork"/);
  assert.match(rich, /project gallery/);
  assert.ok((rich.match(/<figure/g) ?? []).length >= 3);
  assert.match(rich, /Outcome/);
  assert.match(
    rich,
    /<meta property="og:image" content="https:\/\/stillroom\.example\/_assets\//,
  );

  const missing = await (
    await fetch(new URL("/work/north-window/", baseUrl))
  ).text();
  assert.match(missing, /Image archive in progress/);
  assert.doesNotMatch(missing, /project gallery/);
});
