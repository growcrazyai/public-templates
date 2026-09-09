import { readdir, stat } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

export const baseUrl = process.env.SEAM_SITE_URL;
export const siteRoot = resolve(import.meta.dirname, "../../site");
export const clientRoot = join(siteRoot, "dist/client");

if (!baseUrl) throw new Error("SEAM_SITE_URL is required");

async function walk(directory: string, files: string[] = []) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path, files);
    else files.push(path);
  }
  return files;
}

export async function publicHtmlRoutes() {
  const files = await walk(clientRoot);
  const routes = files
    .filter((path) => path.endsWith(".html"))
    .map((path) => {
      const name = relative(clientRoot, path).split(sep).join("/");
      if (name === "index.html") return "/";
      if (name.endsWith("/index.html"))
        return `/${name.slice(0, -"index.html".length)}`;
      return `/${name.replace(/\.html$/, "/")}`;
    });

  const serverFiles = await readdir(join(siteRoot, "dist/server"));
  const manifestFile = serverFiles.find(
    (name) => name.startsWith("manifest_") && name.endsWith(".mjs"),
  );
  if (!manifestFile) throw new Error("Astro server manifest not found");
  const { manifest } = await import(
    pathToFileURL(join(siteRoot, "dist/server", manifestFile)).href
  );
  for (const entry of manifest.routes) {
    const route = entry.routeData;
    if (
      route.origin === "project" &&
      route.type === "page" &&
      !route.prerender &&
      route.pathname
    ) {
      routes.push(
        route.pathname.endsWith("/") ? route.pathname : `${route.pathname}/`,
      );
    }
  }
  return [...new Set(routes)].sort();
}

export async function compressedTransfer(pathname: string) {
  return fetch(new URL(pathname, baseUrl), {
    headers: { "accept-encoding": "br, gzip" },
  });
}

export async function fileBytesByExtension(extension: string) {
  return (await walk(clientRoot))
    .filter((path) => path.endsWith(extension))
    .reduce(
      async (sum, path) => (await sum) + (await stat(path)).size,
      Promise.resolve(0),
    );
}
