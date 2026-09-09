import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { extname, join, normalize } from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";

const port = Number.parseInt(process.env.PORT ?? "4173", 10);
const apiUrl = (process.env.API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const apiOrigin = new URL(apiUrl);
const root = new URL("../dist/", import.meta.url).pathname;
const mime = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

if (!existsSync(join(root, "index.html")))
  throw new Error("dist/index.html is missing; run pnpm build first");
if (!Number.isInteger(port) || port < 1 || port > 65_535)
  throw new Error("PORT must be a valid TCP port");

function encoded(body, request) {
  const accepted = request.headers["accept-encoding"] ?? "";
  if (accepted.includes("br")) return { body: brotliCompressSync(body), encoding: "br" };
  if (accepted.includes("gzip")) return { body: gzipSync(body), encoding: "gzip" };
  return { body };
}

createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
  if (pathname.startsWith("/api/")) {
    const upstream = new URL(request.url ?? pathname, apiOrigin);
    const proxy = (upstream.protocol === "https:" ? httpsRequest : httpRequest)(
      upstream,
      { method: request.method, headers: { ...request.headers, host: upstream.host } },
      (upstreamResponse) => {
        response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
        upstreamResponse.pipe(response);
      },
    );
    proxy.on("error", () => {
      if (!response.headersSent) response.writeHead(502, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          error: { code: "upstream_unavailable", message: "The API service is unavailable" },
        }),
      );
    });
    request.pipe(proxy);
    return;
  }
  const candidate = normalize(join(root, pathname));
  const safePath =
    candidate.startsWith(root) && existsSync(candidate) && statSync(candidate).isFile()
      ? candidate
      : join(root, "index.html");
  response.setHeader(
    "cache-control",
    safePath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
  );
  response.setHeader("content-type", mime[extname(safePath)] ?? "application/octet-stream");
  response.setHeader("vary", "accept-encoding");
  if (safePath.endsWith("index.html")) {
    const html = readFileSync(safePath, "utf8").replace("__DATA_APP_API_URL__", "");
    const result = encoded(Buffer.from(html), request);
    if (result.encoding) response.setHeader("content-encoding", result.encoding);
    response.end(result.body);
    return;
  }
  createReadStream(safePath).pipe(response);
}).listen(port, "0.0.0.0", () => process.stdout.write(`Groundline web listening on ${port}\n`));
