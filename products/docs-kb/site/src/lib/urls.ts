import { siteConfig } from "../config/site.ts";

export function absoluteUrl(path = "/") {
  return new URL(path, siteConfig.url).toString();
}

export function articleUrl(slug: string) {
  return `/articles/${slug}/`;
}

export function topicUrl(topic: string) {
  return `/topics/${topic}/`;
}
