import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const component = process.argv[2];
const allowed = new Set(["web", "api"]);

if (!component || !allowed.has(component)) {
  throw new Error("usage: node scripts/check-boundary.mjs <web|api>");
}

const componentRoot = join(root, component);
const ignored = new Set(["node_modules", ".next", "dist", "coverage"]);
const sourceExtensions = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".json"]);
const violations = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!sourceExtensions.has(extname(entry.name))) continue;

    const content = await readFile(path, "utf8");
    const display = relative(root, path);
    const sibling = component === "web" ? "api" : "web";
    const siblingPatterns = [
      new RegExp(`(?:from\\s+|import\\s*\\()(['\"])\\.\\./(?:\\.\\./)*${sibling}(?:/|\\1)`),
      new RegExp(`(?:file:|workspace:)[^\"']*${sibling}`),
      new RegExp(`['\"]@${sibling}/`),
    ];

    if (siblingPatterns.some((pattern) => pattern.test(content))) {
      violations.push(`${display}: crosses into sibling ${sibling}`);
    }

    if (content.includes("process.env") && display !== "web/lib/env.ts" && display !== "api/src/config/env.ts") {
      violations.push(`${display}: process.env read outside the component env module`);
    }
  }
}

await walk(componentRoot);

const manifest = JSON.parse(await readFile(join(componentRoot, "package.json"), "utf8"));
for (const [name, version] of Object.entries({ ...(manifest.dependencies ?? {}), ...(manifest.devDependencies ?? {}) })) {
  if (typeof version === "string" && /^(?:file:|workspace:)/.test(version)) {
    violations.push(`${component}/package.json: local dependency ${name} crosses a component seam`);
  }
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exit(1);
}

console.log(`${component}: boundary clean`);
