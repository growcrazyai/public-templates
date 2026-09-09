import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl, publicHtmlRoutes } from "./helpers.ts";

test("every public HTML route derived from Astro output is served", async () => {
  const routes = await publicHtmlRoutes();
  assert.deepEqual(
    routes.filter((route) => route.startsWith("/articles/")).sort(),
    [
      "/articles/",
      "/articles/2026-06-05-keyboard-navigation/",
      "/articles/2026-06-20-export-formats/",
      "/articles/2026-07-10-room-status/",
      "/articles/2026-07-31-notification-controls/",
      "/articles/2026-08-14-shared-views/",
      "/articles/2026-08-28-import-preview/",
    ],
  );
  assert.equal(
    routes.filter((route) => route.startsWith("/topics/")).length,
    3,
  );
  assert.equal(routes.filter((route) => route.startsWith("/docs/")).length, 18);
  assert.ok(routes.includes("/changelog/"));
  assert.ok(routes.includes("/contact/"));
  for (const route of routes) {
    const response = await fetch(new URL(route, baseUrl));
    assert.equal(response.status, 200, route);
    assert.match(
      response.headers.get("content-type") ?? "",
      /text\/html/,
      route,
    );
  }
});

test("generated discovery and image routes are served", async () => {
  for (const route of [
    "/rss.xml",
    "/robots.txt",
    "/llms.txt",
    "/sitemap-index.xml",
    "/og/site.png",
    "/og/docs/reference/api-basics.png",
    "/og/changelog.png",
  ]) {
    const response = await fetch(new URL(route, baseUrl));
    assert.equal(response.status, 200, route);
    assert.ok((await response.arrayBuffer()).byteLength > 40, route);
  }
});
