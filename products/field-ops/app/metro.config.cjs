const { getDefaultConfig } = require("expo/metro-config");
const { request: httpRequest } = require("node:http");
const { request: httpsRequest } = require("node:https");
const { dirname } = require("node:path");

const config = getDefaultConfig(dirname(require.resolve("./package.json")));
const enhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhance ? enhance(middleware, server) : middleware;
  if (!process.env.API_URL) return next;
  const upstream = new URL(process.env.API_URL);
  if (!["http:", "https:"].includes(upstream.protocol) || upstream.username || upstream.password) {
    throw new Error("api-binding-invalid");
  }
  return (request, response, done) => {
    if (!request.url?.startsWith("/api/")) return next(request, response, done);
    const destination = new URL(upstream.origin);
    const incoming = new URL(request.url, "http://dev.local");
    destination.pathname = incoming.pathname;
    destination.search = incoming.search;
    const forwarded = (destination.protocol === "https:" ? httpsRequest : httpRequest)(destination, {
      method: request.method,
      headers: { ...request.headers, host: destination.host },
    }, (received) => {
      response.writeHead(received.statusCode ?? 502, received.headers);
      received.on("error", () => response.destroy());
      received.pipe(response);
    });
    forwarded.setTimeout(10000, () => forwarded.destroy(new Error("api-timeout")));
    forwarded.on("error", () => {
      if (response.headersSent) response.destroy();
      else response.writeHead(502, { "content-type": "application/json" }).end(JSON.stringify({ error: { code: "UPSTREAM_UNAVAILABLE" } }));
    });
    request.on("aborted", () => forwarded.destroy());
    response.on("close", () => { if (!response.writableEnded) forwarded.destroy(); });
    request.pipe(forwarded);
  };
};
module.exports = config;
