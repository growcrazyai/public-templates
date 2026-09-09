import { createServer } from "vite";

const upstream = new URL(process.argv[2]);
if (!["http:", "https:"].includes(upstream.protocol) || upstream.username || upstream.password) {
  throw new Error("api-binding-invalid");
}
const port = Number(process.argv[3]);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("dev-port-invalid");

const server = await createServer({
  server: {
    host: "0.0.0.0",
    port,
    strictPort: true,
    allowedHosts: [".e2b.app"],
    proxy: { "/api": { target: upstream.origin, changeOrigin: true } },
  },
});
await server.listen();
server.printUrls();
