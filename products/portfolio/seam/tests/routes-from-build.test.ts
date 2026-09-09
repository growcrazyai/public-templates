import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl, publicHtmlRoutes } from "./helpers.ts";

test("every public HTML route derived from Astro output is served", async () => {
  const routes = await publicHtmlRoutes();
  assert.equal(
    routes.filter(
      (route) => route.startsWith("/articles/") && route !== "/articles/",
    ).length,
    3,
  );
  assert.equal(
    routes.filter((route) => route.startsWith("/topics/")).length,
    3,
  );
  assert.equal(
    routes.filter((route) => route.startsWith("/work/") && route !== "/work/")
      .length,
    8,
  );
  assert.ok(routes.includes("/work/"));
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
    "/og/articles/reading-the-room-before-drawing-the-sign.png",
    "/og/work.png",
  ]) {
    const response = await fetch(new URL(route, baseUrl));
    assert.equal(response.status, 200, route);
    assert.ok((await response.arrayBuffer()).byteLength > 40, route);
  }
});
