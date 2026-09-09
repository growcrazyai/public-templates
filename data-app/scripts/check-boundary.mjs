import { readFile, readdir } from "node:fs/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const component = process.argv[2];
if (!new Set(["web", "api"]).has(component))
  throw new Error("usage: node scripts/check-boundary.mjs <web|api>");

const componentRoot = join(root, component);
const sibling = component === "web" ? "api" : "web";
const siblingRoot = join(root, sibling);
const ignored = new Set([
  "node_modules",
  "dist",
  ".venv",
  ".pytest_cache",
  ".mypy_cache",
  ".ruff_cache",
  "__pycache__",
]);
const extensions = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".json", ".py", ".toml"]);
const violations = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!extensions.has(extname(entry.name))) continue;
    const source = await readFile(path, "utf8");
    const display = relative(root, path);
    const importPattern = /(?:from\s+|import\s*\(\s*)["']([^"']+)["']/g;
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier.startsWith(".")) continue;
      const target = resolve(dirname(path), specifier);
      if (target === siblingRoot || target.startsWith(`${siblingRoot}${sep}`)) {
        violations.push(`${display}: crosses into sibling ${sibling}`);
      }
    }
    if (new RegExp(`(?:file:|workspace:)[^"'\\n]*${sibling}(?:/|$)`).test(source)) {
      violations.push(`${display}: declares a dependency on sibling ${sibling}`);
    }
    if (
      component === "web" &&
      source.includes("process.env") &&
      display !== "web/src/lib/env.ts" &&
      display !== "web/scripts/serve.mjs"
    )
      violations.push(`${display}: process.env read outside web/src/lib/env.ts`);
    if (
      component === "api" &&
      /(?:os\.environ|os\.getenv|environ\.get)/.test(source) &&
      display !== "api/src/config.py"
    )
      violations.push(`${display}: environment read outside api/src/config.py`);
  }
}

await walk(componentRoot);
if (violations.length) {
  console.error(violations.join("\n"));
  process.exit(1);
}
console.log(`${component}: boundary clean`);
