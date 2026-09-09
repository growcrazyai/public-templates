import { brotliCompress, gzip } from "node:zlib";
import { promisify } from "node:util";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
const compressible = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".svg",
  ".txt",
  ".xml",
]);
let count = 0;

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
    } else if (compressible.has(extname(entry.name))) {
      const source = await readFile(path);
      await Promise.all([
        writeFile(`${path}.br`, await brotli(source)),
        writeFile(`${path}.gz`, await gzipAsync(source)),
      ]);
      count += 1;
    }
  }
}

await walk("dist/client");
console.log(`precompressed ${count} static assets`);
