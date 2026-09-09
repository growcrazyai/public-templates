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
  assert.ok(routes.includes("/"));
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

test("calendar, discovery, and image routes are served", async () => {
  for (const route of [
    "/rss.xml",
    "/robots.txt",
    "/llms.txt",
    "/sitemap-index.xml",
    "/og/site.png",
    "/og/articles/why-lattice-day-is-one-day.png",
  ]) {
    const response = await fetch(new URL(route, baseUrl));
    assert.equal(response.status, 200, route);
    assert.ok((await response.arrayBuffer()).byteLength > 40, route);
  }
  const calendar = await fetch(new URL("/event.ics", baseUrl));
  assert.equal(calendar.status, 200);
  assert.match(calendar.headers.get("content-type") ?? "", /text\/calendar/);
  assert.match(
    calendar.headers.get("content-disposition") ?? "",
    /lattice-day-2026\.ics/,
  );
  const body = await calendar.text();
  for (const line of [
    "BEGIN:VCALENDAR",
    "DTSTART:20261112T090000Z",
    "LOCATION:The Briggait",
    "END:VCALENDAR",
  ])
    assert.match(body, new RegExp(line));
});
