import { OGImageRoute } from "astro-og-canvas";
import { getArticles } from "../../content-source";
import { ogConfig } from "../../config/og";
import { siteConfig } from "../../config/site";

export const prerender = true;

const articles = await getArticles();
type OgPage = { title: string; description: string };
const pages: Record<string, OgPage> = Object.fromEntries([
  ["site", { title: siteConfig.name, description: siteConfig.description }],
  [
    "work",
    {
      title: "Selected work",
      description:
        "Eight identity, editorial, and spatial design projects by Stillroom.",
    },
  ],
  [
    "about",
    {
      title: "About Stillroom",
      description:
        "An independent Bristol design practice for identity, editorial, and place.",
    },
  ],
  [
    "contact",
    {
      title: "Contact",
      description:
        "Tell Stillroom about an identity, editorial, or spatial design project.",
    },
  ],
  [
    "articles",
    {
      title: "Studio notes",
      description:
        "Notes on observation, identity systems, and design production.",
    },
  ],
  ...articles.map((article) => [
    `articles/${article.id}`,
    { title: article.data.title, description: article.data.summary },
  ]),
]);

export const { getStaticPaths, GET } = await OGImageRoute<OgPage>({
  pages,
  getSlug: (path) => path,
  getImageOptions: (_path, page) => ({
    title: page.title,
    description: page.description,
    bgGradient: [ogConfig.background],
    border: { color: ogConfig.accent, width: 24, side: "inline-start" },
    padding: 72,
    fonts: [
      "./node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    ],
    font: {
      title: {
        color: ogConfig.foreground,
        size: 76,
        weight: "SemiBold",
        lineHeight: 1.05,
        families: ["Inter"],
      },
      description: {
        color: ogConfig.foreground,
        size: 32,
        weight: "Normal",
        lineHeight: 1.35,
        families: ["Inter"],
      },
    },
  }),
});
