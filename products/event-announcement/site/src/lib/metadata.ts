import type { Article } from "../content-source/index.ts";
import { eventConfig, siteConfig } from "../config/site.ts";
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
    name: siteConfig.organization.name,
    url: absoluteUrl("/"),
    description: siteConfig.organization.description,
  };
}

export function eventJsonLd(
  remaining = eventConfig.capacity - eventConfig.seededReserved,
) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: eventConfig.name,
    description: eventConfig.promise,
    startDate: eventConfig.start,
    endDate: eventConfig.end,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
    location: {
      "@type": "Place",
      name: eventConfig.venue,
      address: {
        "@type": "PostalAddress",
        streetAddress: eventConfig.street,
        addressLocality: eventConfig.city,
        postalCode: eventConfig.postcode,
        addressCountry: eventConfig.country,
      },
    },
    organizer: {
      "@type": "Organization",
      name: siteConfig.organization.name,
      url: siteConfig.url,
    },
    offers: {
      "@type": "Offer",
      url: `${siteConfig.url}/#rsvp`,
      price: "0",
      priceCurrency: "GBP",
      availability:
        remaining > 0
          ? "https://schema.org/LimitedAvailability"
          : "https://schema.org/SoldOut",
      validFrom: "2026-07-01T09:00:00+01:00",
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
    publisher: { "@type": "Organization", name: siteConfig.organization.name },
  };
}
