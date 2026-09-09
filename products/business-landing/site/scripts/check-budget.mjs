import { readdir, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import budget from "../budget.json" with { type: "json" };

const totals = { ".js": 0, ".css": 0 };

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (extname(entry.name) in totals)
      totals[extname(entry.name)] += (await stat(path)).size;
  }
}

await walk("dist/client");
if (totals[".js"] > budget.javascriptBytes) {
  throw new Error(
    `JavaScript ${totals[".js"]} exceeds ${budget.javascriptBytes} bytes`,
  );
}
if (totals[".css"] > budget.cssBytes) {
  throw new Error(`CSS ${totals[".css"]} exceeds ${budget.cssBytes} bytes`);
}
console.log(
  `bundle budget green: JS ${totals[".js"]} B; CSS ${totals[".css"]} B`,
);
