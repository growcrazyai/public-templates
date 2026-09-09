import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import icon from "astro-icon";

export default defineConfig({
  site: "https://rookwoodjoinery.example",
  output: "server",
  adapter: node({ mode: "middleware" }),
  integrations: [sitemap(), icon()],
  vite: { plugins: [tailwindcss()], server: { allowedHosts: [".e2b.app"], strictPort: true } },
  compressHTML: true,
  build: { assets: "_assets", inlineStylesheets: "auto" },
  image: { responsiveStyles: true, layout: "constrained" },
  security: {
    checkOrigin: true,
    allowedDomains: [
      { hostname: "rookwoodjoinery.example", protocol: "https" },
      { hostname: "localhost", protocol: "http" },
      { hostname: "127.0.0.1", protocol: "http" },
    ],
  },
});
