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
    "@type": "HomeAndConstructionBusiness",
    name: "Rookwood Joinery",
    url: absoluteUrl("/"),
    description:
      "Fitted storage, kitchen cabinetry, and joinery repair made in Bath.",
    email: "hello@rookwoodjoinery.example",
    telephone: "+44 1225 555 014",
    priceRange: "£££",
    address: {
      "@type": "PostalAddress",
      streetAddress: "14 Foundry Yard",
      addressLocality: "Bath",
      postalCode: "BA1 5NN",
      addressCountry: "GB",
    },
    areaServed: ["Bath", "Bristol", "North Somerset"],
    openingHoursSpecification: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
    ].map((dayOfWeek) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek,
      opens: "08:00",
      closes: "17:00",
    })),
    knowsAbout: ["Fitted storage", "Kitchen cabinetry", "Joinery repair"],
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
    publisher: { "@type": "Organization", name: "Rookwood Joinery" },
  };
}
