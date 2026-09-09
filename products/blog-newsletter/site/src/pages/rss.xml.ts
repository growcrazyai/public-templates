import rss from "@astrojs/rss";
import { getArticles } from "../content-source";
import { siteConfig } from "../config/site";
import { articleUrl } from "../lib/urls";

export const prerender = true;

export async function GET() {
  const articles = await getArticles();
  return rss({
    title: siteConfig.name,
    description: siteConfig.description,
    site: siteConfig.url,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.publishedAt,
      link: articleUrl(article.id),
    })),
  });
}
