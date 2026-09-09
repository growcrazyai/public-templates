import assert from "node:assert/strict";
import test from "node:test";
import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser } from "playwright";
import {
  baseUrl,
  compressedTransfer,
  fileBytesByExtension,
} from "./helpers.ts";

async function launchBrowser(): Promise<Browser> {
  if (process.env.CHROME_PATH)
    return chromium.launch({
      executablePath: process.env.CHROME_PATH,
      args: ["--disable-brave-update"],
    });
  try {
    return await chromium.launch();
  } catch {
    return chromium.launch({ channel: "chrome" });
  }
}

test("static output stays within initial bundle budgets and negotiates compression", async () => {
  assert.ok((await fileBytesByExtension(".js")) <= 75 * 1024);
  assert.ok((await fileBytesByExtension(".css")) <= 30 * 1024);
  const response = await compressedTransfer("/articles/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-encoding") ?? "", /br|gzip/);
  assert.match(response.headers.get("vary") ?? "", /accept-encoding/i);
});

test("representative pages are axe-clean in the production server", async () => {
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    for (const route of [
      "/",
      "/services/positioning-sprint/",
      "/work/harbour-room/",
      "/articles/what-positioning-needs-to-decide/",
      "/contact/",
    ]) {
      await page.goto(new URL(route, baseUrl).toString(), {
        waitUntil: "networkidle",
      });
      for (const theme of ["light", "dark"] as const) {
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
        const results = await new AxeBuilder({ page }).analyze();
        assert.deepEqual(
          results.violations.map(({ id }) => id),
          [],
          `${route} (${theme})`,
        );
      }
    }
    await context.close();
  } finally {
    await browser.close();
  }
});

test("responsive layouts and mobile navigation remain usable", async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of [
        "/",
        "/articles/",
        "/services/",
        "/work/harbour-room/",
        "/articles/what-positioning-needs-to-decide/",
        "/contact/",
      ]) {
        await page.goto(new URL(route, baseUrl).toString(), {
          waitUntil: "networkidle",
        });
        const dimensions = await page.evaluate(() => ({
          body: document.body.scrollWidth,
          viewport: document.documentElement.clientWidth,
        }));
        assert.ok(
          dimensions.body <= dimensions.viewport,
          `${route} overflows at ${width}px`,
        );
      }
    }
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto(new URL("/", baseUrl).toString());
    const menu = page.locator("summary", { hasText: "Menu" });
    await menu.click();
    assert.equal(
      await page.locator("details.mobile-nav").getAttribute("open"),
      "",
    );
    const mobileInsightsLink = page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Insights" });
    await mobileInsightsLink.focus();
    assert.equal(
      await mobileInsightsLink.evaluate(
        (node) => document.activeElement === node,
      ),
      true,
    );
  } finally {
    await browser.close();
  }
});

test("search and form feedback states are executable", async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.goto(new URL("/articles/", baseUrl).toString());
    const search = page.getByRole("searchbox", { name: "Search articles" });
    await search.fill("positioning");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByText(/result/).waitFor();
    assert.ok(await page.getByRole("link", { name: /positioning/i }).count());

    await search.fill("unfindable phrase");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByText("No matching insights.").waitFor();

    await page.route("**/api/search?*", (route) => route.abort());
    await search.fill("launch");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByText(/Search is temporarily unavailable/).waitFor();

    for (const state of ["success", "server-error"]) {
      await page.goto(new URL(`/contact/?status=${state}`, baseUrl).toString());
      assert.equal(
        await page.locator(`[data-current-state="${state}"]`).count(),
        1,
      );
    }
    await page.goto(
      new URL(
        "/contact/?status=validation-error&error=Name+is+too+short",
        baseUrl,
      ).toString(),
    );
    await page.getByRole("alert").waitFor();
    for (const state of [
      "newsletter-success",
      "newsletter-validation-error",
      "newsletter-server-error",
    ]) {
      await page.goto(new URL(`/?newsletter=${state}`, baseUrl).toString());
      await page.locator(`.${state}:visible`).waitFor();
    }
  } finally {
    await browser.close();
  }
});
