import type { Article } from "../content-source/index.ts";
import { absoluteUrl, articleUrl } from "./urls.ts";

export function articleMetadata(article: Article) {
  return {
    title: article.data.title,
    description: article.data.description,
    canonical: article.data.canonical ?? absoluteUrl(articleUrl(article.id)),
    publishedTime: article.data.publishedAt.toISOString(),
    modifiedTime: (
      article.data.updatedAt ?? article.data.publishedAt
    ).toISOString(),
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Field Notes Studio",
    url: absoluteUrl("/"),
    description:
      "An independent editorial studio studying useful systems in the field.",
  };
}

export function articleJsonLd(article: Article, authorName: string) {
  const metadata = articleMetadata(article);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.data.title,
    description: metadata.description,
    datePublished: metadata.publishedTime,
    dateModified: metadata.modifiedTime,
    mainEntityOfPage: metadata.canonical,
    author: { "@type": "Person", name: authorName },
    publisher: { "@type": "Organization", name: "Field Notes Studio" },
  };
}
