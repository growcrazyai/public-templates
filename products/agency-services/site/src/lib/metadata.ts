import type { Article, Project } from "../content-source/index.ts";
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
    "@type": "ProfessionalService",
    name: "Nearfield Studio",
    url: absoluteUrl("/"),
    description:
      "A Glasgow strategy and design studio for organisations at a useful point of change.",
    email: "newwork@nearfield.example",
    areaServed: ["United Kingdom", "Europe"],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Glasgow",
      addressCountry: "GB",
    },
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
    publisher: { "@type": "Organization", name: "Nearfield Studio" },
  };
}

export function projectJsonLd(project: Project) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.data.title,
    description: project.data.description,
    dateCreated: String(project.data.year),
    creator: { "@type": "ProfessionalService", name: "Nearfield Studio" },
    url: absoluteUrl(`/work/${project.id}/`),
  };
}
