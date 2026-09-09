import type { APIRoute } from "astro";
import { getArticles } from "../../content-source";
import { searchRecords } from "../../lib/search";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const query = url.searchParams.get("q") ?? "";
  const articles = await getArticles();
  const records = articles.map((article) => ({
    slug: article.id,
    title: article.data.title,
    description: article.data.description,
    summary: article.data.summary,
    topics: article.data.topics,
  }));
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
