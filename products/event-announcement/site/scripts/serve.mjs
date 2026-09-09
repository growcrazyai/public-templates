import { createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { handler } from "../dist/server/entry.mjs";
import { runtimeEnv } from "../src/config/env.ts";

const clientRoot = resolve(import.meta.dirname, "../dist/client");
const types = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gz": "application/octet-stream",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".ics": "text/calendar; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

async function existingFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

async function staticPath(requestUrl) {
  const pathname = decodeURIComponent(
    new URL(requestUrl, "http://site.local").pathname,
  );
  const relative = normalize(pathname).replace(/^[/\\]+/, "");
  const base = join(clientRoot, relative);
  const candidates = pathname.endsWith("/")
    ? [join(base, "index.html"), `${base.replace(/[/\\]$/, "")}.html`]
    : extname(pathname)
      ? [base]
      : [join(base, "index.html"), `${base}.html`];
  for (const candidate of candidates) {
    if (!candidate.startsWith(`${clientRoot}/`) && candidate !== clientRoot)
      continue;
    if (await existingFile(candidate)) return candidate;
  }
  return undefined;
}

const server = createServer(async (request, response) => {
  if (request.method === "GET" || request.method === "HEAD") {
    const path = await staticPath(request.url ?? "/");
    if (path) {
      const accepted = request.headers["accept-encoding"] ?? "";
      let selected = path;
      let encoding;
      if (accepted.includes("br") && (await existingFile(`${path}.br`))) {
        selected = `${path}.br`;
        encoding = "br";
      } else if (
        accepted.includes("gzip") &&
        (await existingFile(`${path}.gz`))
      ) {
        selected = `${path}.gz`;
        encoding = "gzip";
      }
      const info = await stat(selected);
      response.statusCode = 200;
      response.setHeader(
        "Content-Type",
        types[extname(path)] ?? "application/octet-stream",
      );
      response.setHeader("Content-Length", info.size);
      response.setHeader("Vary", "Accept-Encoding");
      response.setHeader("X-Content-Type-Options", "nosniff");
      if (extname(path) === ".ics")
        response.setHeader(
          "Content-Disposition",
          'attachment; filename="lattice-day-2026.ics"',
        );
      if (
        path.includes(`${join("dist", "client", "_assets")}`) ||
        path.includes("/_assets/")
      ) {
        response.setHeader(
          "Cache-Control",
          "public, max-age=31536000, immutable",
        );
      }
      if (encoding) response.setHeader("Content-Encoding", encoding);
      if (request.method === "HEAD") response.end();
      else createReadStream(selected).pipe(response);
      return;
    }
  }
  handler(request, response);
});

await access(clientRoot);
server.listen(runtimeEnv.port, "0.0.0.0", () => {
  console.log(`Lattice Day listening on ${runtimeEnv.port}`);
});
