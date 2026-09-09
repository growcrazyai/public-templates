import assert from "node:assert/strict";
import test from "node:test";
import { baseUrl, publicHtmlRoutes } from "./helpers.ts";

test("every public HTML route derived from Astro output is served", async () => {
  const routes = await publicHtmlRoutes();
  assert.equal(
    routes.filter(
      (route) => route.startsWith("/articles/") && route !== "/articles/",
    ).length,
    14,
  );
  assert.equal(
    routes.filter((route) => route.startsWith("/topics/")).length,
    4,
  );
  assert.equal(
    routes.filter((route) => route.startsWith("/authors/")).length,
    2,
  );
  assert.ok(routes.includes("/newsletter/"));
  assert.ok(routes.includes("/newsletter/confirmed/"));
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
    "/og/articles/reading-the-river.png",
    "/topics/observation/rss.xml",
    "/topics/practice/rss.xml",
    "/topics/stewardship/rss.xml",
    "/topics/places/rss.xml",
  ]) {
    const response = await fetch(new URL(route, baseUrl));
    assert.equal(response.status, 200, route);
    assert.ok((await response.arrayBuffer()).byteLength > 40, route);
    if (route.endsWith("rss.xml"))
      assert.match(response.headers.get("content-type") ?? "", /xml/);
  }
});
