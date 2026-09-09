import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import {
  getArticlesByTopic,
  getTopics,
  type Topic,
} from "../../../content-source";
import { siteConfig } from "../../../config/site";
import { articleUrl } from "../../../lib/urls";

export const prerender = true;

export async function getStaticPaths() {
  return (await getTopics()).map((topic) => ({
    params: { topic: topic.id },
    props: { topic },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const topic = props.topic as Topic;
  const articles = await getArticlesByTopic(topic.id);
  return rss({
    title: `${topic.data.title} — ${siteConfig.name}`,
    description: topic.data.description,
    site: siteConfig.url,
    items: articles.map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.publishedAt,
      link: articleUrl(article.id),
    })),
  });
};
