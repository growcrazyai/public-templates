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

test("the full product delta is mounted in rendered pages", async () => {
  const home = await (await fetch(new URL("/", baseUrl))).text();
  for (const client of [
    "Amina Kerr",
    "Dev Patel",
    "Rosa Lin",
    "Tom Arlen",
    "Ellie Shaw",
  ])
    assert.match(home, new RegExp(client));

  const about = await (await fetch(new URL("/about/", baseUrl))).text();
  assert.equal((about.match(/class="author-card"/g) ?? []).length, 4);

  const service = await (
    await fetch(new URL("/services/positioning-sprint/", baseUrl))
  ).text();
  assert.equal((service.match(/<li[ >]/g) ?? []).length >= 7, true);
  assert.match(service, /Best for/);
  assert.match(service, /Deliverables/);

  const project = await (
    await fetch(new URL("/work/harbour-room/", baseUrl))
  ).text();
  assert.match(project, /"@type":"CreativeWork"/);
  assert.match(project, /Outcome/);
});

test("long-form insight exercises structured editorial content", async () => {
  const html = await (
    await fetch(new URL("/articles/what-positioning-needs-to-decide/", baseUrl))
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
