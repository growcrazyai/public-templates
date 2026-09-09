import type { APIRoute } from "astro";
import { docSections, getArticles, getDocs } from "../../content-source";
import { searchRecords, type SearchRecord } from "../../lib/search";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const query = url.searchParams.get("q") ?? "";
  const [docs, articles] = await Promise.all([getDocs(), getArticles()]);
  const sectionNames = new Map(
    docSections.map((section) => [section.id, section.title]),
  );
  const records: SearchRecord[] = [
    ...docs.map((doc) => ({
      slug: doc.id,
      title: doc.data.title,
      description: doc.data.description,
      summary: doc.data.summary,
      section: doc.data.section,
      sectionTitle: sectionNames.get(doc.data.section) ?? doc.data.section,
      href: `/docs/${doc.id}/`,
      kind: "doc" as const,
    })),
    ...articles.map((article) => ({
      slug: article.id,
      title: article.data.title,
      description: article.data.description,
      summary: article.data.summary,
      section: "changelog",
      sectionTitle: "Changelog",
      href: `/changelog/#${article.id}`,
      kind: "changelog" as const,
    })),
  ];
  return Response.json(
    { query, results: searchRecords(records, query) },
    {
      headers: {
        "cache-control": "public, max-age=60",
        "x-content-type-options": "nosniff",
      },
    },
  );
};
