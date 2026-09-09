import { OGImageRoute } from "astro-og-canvas";
import { getArticles, getDocs } from "../../content-source";
import { ogConfig } from "../../config/og";
import { siteConfig } from "../../config/site";

export const prerender = true;

const articles = await getArticles();
const docs = await getDocs();
type OgPage = { title: string; description: string };
const pages: Record<string, OgPage> = Object.fromEntries([
  ["site", { title: siteConfig.name, description: siteConfig.description }],
  [
    "changelog",
    {
      title: "Cairn changelog",
      description: "A chronological record of meaningful changes to Cairn.",
    },
  ],
  [
    "contact",
    {
      title: "Contact support",
      description:
        "Send Cairn support the exact problem, page, or error message you are seeing.",
    },
  ],
  [
    "about",
    {
      title: "About Cairn Help",
      description:
        "How verified product behavior becomes searchable documentation.",
    },
  ],
  ...docs.map((doc) => [
    `docs/${doc.id}`,
    { title: doc.data.title, description: doc.data.summary },
  ]),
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
