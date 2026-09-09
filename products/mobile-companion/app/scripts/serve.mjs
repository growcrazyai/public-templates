import { randomUUID } from "node:crypto";
import { createReadStream, realpathSync, statSync } from "node:fs";
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const contentTypes = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
};

export function previewConfiguration(environment, root) {
  if (!environment.API_URL) throw new Error("preview-api-binding-required");
  let upstream;
  try { upstream = new URL(environment.API_URL); }
  catch { throw new Error("preview-api-binding-invalid"); }
  const local = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/?$/.exec(environment.API_URL);
  const resident = local !== null && Number(local[1]) <= 65535;
  if (
    !["http:", "https:"].includes(upstream.protocol) || upstream.username || upstream.password ||
    upstream.search || upstream.hash || upstream.pathname !== "/" ||
    ["localhost", "0.0.0.0", "[::1]"].includes(upstream.hostname) || (/^127\./.test(upstream.hostname) && !resident)
  ) throw new Error("preview-api-binding-invalid");
  const port = Number(environment.PORT ?? 8081);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("preview-port-invalid");
  return { upstream, port, root: realpathSync(root) };
}

function endToEnd(headers) {
  const excluded = new Set([
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te",
    "trailer", "transfer-encoding", "upgrade",
    ...String(headers.connection ?? "").toLowerCase().split(",").map((value) => value.trim()),
  ]);
  return Object.fromEntries(Object.entries(headers).filter(([key]) => !excluded.has(key.toLowerCase())));
}

function envelope(response, status, code) {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  response.end(JSON.stringify({ error: { code, message: "The API service is unavailable.", requestId: randomUUID() } }));
}

export function createPreviewServer({ upstream, root, timeoutMs = 10000 }) {
  const exportRoot = realpathSync(root);
  return createServer((request, response) => {
    let incoming;
    let decoded;
    try {
      const rawPath = (request.url ?? "/").split(/[?#]/, 1)[0];
      const rawDecoded = decodeURIComponent(rawPath);
      if (rawDecoded.split(/[\\/]/).some((part) => part === "..")) throw new Error("path");
      incoming = new URL(request.url ?? "/", "http://preview.invalid");
      decoded = decodeURIComponent(incoming.pathname);
      if (decoded.split(/[\\/]/).some((part) => part === "..") || decoded.includes("\0")) throw new Error("path");
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (incoming.pathname.startsWith("/api/")) {
      const destination = new URL(upstream.origin);
      destination.pathname = incoming.pathname;
      destination.search = incoming.search;
      const forwarded = (destination.protocol === "https:" ? httpsRequest : httpRequest)(destination, {
        method: request.method,
        headers: { ...endToEnd(request.headers), host: destination.host },
      }, (received) => {
        response.writeHead(received.statusCode ?? 502, endToEnd(received.headers));
        received.on("error", () => response.destroy());
        received.on("end", () => clearTimeout(timer));
        received.pipe(response);
      });
      const timer = setTimeout(() => {
        envelope(response, 504, "UPSTREAM_TIMEOUT");
        forwarded.destroy();
      }, timeoutMs);
      forwarded.on("error", () => {
        clearTimeout(timer);
        if (!response.writableEnded) envelope(response, 502, "UPSTREAM_UNAVAILABLE");
      });
      request.on("aborted", () => forwarded.destroy());
      response.on("close", () => {
        clearTimeout(timer);
        if (!response.writableEnded) forwarded.destroy();
      });
      request.pipe(forwarded);
      return;
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { allow: "GET, HEAD" }).end();
      return;
    }
    const candidate = resolve(exportRoot, "." + decoded);
    const candidates = extname(candidate)
      ? [candidate]
      : [resolve(candidate, "index.html"), candidate + ".html", resolve(exportRoot, "index.html")];
    let selected;
    for (const item of candidates) {
      try {
        const actual = realpathSync(item);
        const within = relative(exportRoot, actual);
        if (within.startsWith(".." + sep) || within === ".." || isAbsolute(within)) continue;
        if (statSync(actual).isFile()) { selected = actual; break; }
      } catch { continue; }
    }
    if (!selected) { response.writeHead(404).end(); return; }
    response.writeHead(200, {
      "content-type": contentTypes[extname(selected)] ?? "application/octet-stream",
      "content-length": statSync(selected).size,
      "cache-control": extname(selected) === ".html" ? "no-cache" : "public, max-age=3600",
      "x-content-type-options": "nosniff",
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(selected).on("error", () => response.destroy()).pipe(response);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = previewConfiguration({ API_URL: process.argv[2], PORT: process.argv[3] }, new URL("../dist/", import.meta.url));
  createPreviewServer(options).listen(options.port, "0.0.0.0");
}
