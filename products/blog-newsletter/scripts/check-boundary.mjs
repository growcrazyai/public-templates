import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const component = process.argv[2];

if (component !== "site") throw new Error("usage: node scripts/check-boundary.mjs site");

const ignored = new Set(["node_modules", "dist", ".astro", "coverage"]);
const inspected = new Set([".astro", ".cjs", ".js", ".json", ".mjs", ".ts"]);
const violations = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!inspected.has(extname(entry.name))) continue;
    const content = await readFile(path, "utf8");
    const display = relative(root, path);
    if (
      content.includes("process.env") &&
      display !== "site/src/config/env.ts" &&
      display !== "site/lighthouserc.cjs"
    ) {
      violations.push(`${display}: process.env read outside src/config/env.ts`);
    }
    if (display.startsWith("site/src/pages/") && content.includes('from "astro:content"')) {
      violations.push(`${display}: page bypasses the content-source seam`);
    }
  }
}

await walk(join(root, "site"));
const manifest = JSON.parse(await readFile(join(root, "site/package.json"), "utf8"));
for (const [name, version] of Object.entries({
  ...(manifest.dependencies ?? {}),
  ...(manifest.devDependencies ?? {}),
})) {
  if (typeof version === "string" && /^(?:file:|workspace:)/.test(version)) {
    violations.push(`site/package.json: local dependency ${name} crosses the slice boundary`);
  }
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exit(1);
}
console.log("site: boundary clean");
