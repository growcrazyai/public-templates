import { readFile, readdir, realpath } from "node:fs/promises";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const component = process.argv[2];
const allowed = new Set(["app", "api", "seam"]);

if (!component || !allowed.has(component)) {
  throw new Error("usage: node scripts/check-boundary.mjs <app|api|seam>");
}

const componentRoot = join(root, component);
const ignored = new Set(["node_modules", ".expo", "dist", "coverage", ".gate-tmp"]);
const sourceExtensions = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".json"]);
const publicSeamFiles = new Set([join(root, "app/contracts/api.openapi.json")]);
const violations = [];

function escapesComponent(target) {
  const pathFromComponent = relative(componentRoot, target);
  return pathFromComponent === ".." || pathFromComponent.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(pathFromComponent);
}

function checkRelativeReference(path, display, specifier, kind) {
  if (!specifier.startsWith(".")) return;
  const target = resolve(dirname(path), specifier);
  if (!escapesComponent(target)) return;
  if (component === "seam" && kind === "public contract" && publicSeamFiles.has(target)) return;
  violations.push(`${display}: ${kind} escapes the ${component} component (${specifier})`);
}

function matches(content, pattern) {
  return [...content.matchAll(pattern)].map((match) => match[1]);
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name.startsWith(".gate-tmp.")) continue;
    const path = join(directory, entry.name);
    const display = relative(root, path);
    if (entry.isSymbolicLink()) {
      const target = await realpath(path);
      if (escapesComponent(target)) violations.push(`${display}: symlink escapes the ${component} component`);
    }
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!sourceExtensions.has(extname(entry.name))) continue;

    const content = await readFile(path, "utf8");
    const moduleSpecifiers = [
      ...matches(content, /\bfrom\s*["']([^"']+)["']/g),
      ...matches(content, /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
      ...matches(content, /\bimport\s*["']([^"']+)["']/g),
      ...matches(content, /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g),
    ];
    for (const specifier of moduleSpecifiers) checkRelativeReference(path, display, specifier, "module reference");
    for (const specifier of matches(content, /new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g)) {
      checkRelativeReference(path, display, specifier, "public contract");
    }

    const allowedEnvironmentFile =
      component === "seam" || display === "app/src/lib/env.ts" || display === "app/metro.config.cjs" || display === "api/src/config/env.ts";
    if (content.includes("process.env") && !allowedEnvironmentFile) {
      violations.push(`${display}: process.env read outside the component env module`);
    }
  }
}

await walk(componentRoot);

const manifest = JSON.parse(await readFile(join(componentRoot, "package.json"), "utf8"));
for (const [name, version] of Object.entries({
  ...(manifest.dependencies ?? {}),
  ...(manifest.devDependencies ?? {}),
})) {
  if (typeof version === "string" && /^(?:file:|workspace:)/.test(version)) {
    violations.push(`${component}/package.json: local dependency ${name} crosses a component seam`);
  }
}

if (violations.length) {
  console.error(violations.join("\n"));
  process.exit(1);
}

console.log(`${component}: boundary clean`);
