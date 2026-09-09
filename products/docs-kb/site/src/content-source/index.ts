import {
  getCollection,
  getEntry,
  render,
  type CollectionEntry,
} from "astro:content";

export type Article = CollectionEntry<"articles">;
export type Author = CollectionEntry<"authors">;
export type Topic = CollectionEntry<"topics">;
export type Doc = CollectionEntry<"docs">;

export const docSections = [
  {
    id: "getting-started",
    title: "Getting started",
    description: "Set up your workspace and bring the first people in.",
  },
  {
    id: "guides",
    title: "Guides",
    description: "Put Cairn's everyday planning tools to work.",
  },
  {
    id: "reference",
    title: "Reference",
    description: "Exact behavior, formats, permissions, and shortcuts.",
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    description: "Diagnose common problems and recover safely.",
  },
] as const;

export async function getArticles() {
  return (await getCollection("articles", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf(),
  );
}

export async function getFeaturedArticles() {
  return (await getArticles()).filter(({ data }) => data.featured);
}

export async function getArticle(slug: string) {
  const entry = await getEntry("articles", slug);
  return entry && !entry.data.draft ? entry : undefined;
}

export async function renderArticle(article: Article) {
  return render(article);
}

export async function getAuthors() {
  return getCollection("authors");
}

export async function getAuthor(id: string) {
  return getEntry("authors", id);
}

export async function getTopics() {
  return getCollection("topics");
}

export async function getTopic(id: string) {
  return getEntry("topics", id);
}

export async function getArticlesByTopic(topic: string) {
  return (await getArticles()).filter(({ data }) =>
    data.topics.includes(topic),
  );
}

export async function getRelatedArticles(article: Article, limit = 3) {
  return (await getArticles())
    .filter(
      (candidate) =>
        candidate.id !== article.id &&
        candidate.data.topics.some((topic) =>
          article.data.topics.includes(topic),
        ),
    )
    .slice(0, limit);
}

export async function getDocs() {
  const sectionOrder = new Map(
    docSections.map((section, index) => [section.id, index]),
  );
  return (await getCollection("docs")).sort(
    (a, b) =>
      (sectionOrder.get(a.data.section) ?? 99) -
        (sectionOrder.get(b.data.section) ?? 99) || a.data.order - b.data.order,
  );
}

export async function getDoc(slug: string) {
  return getEntry("docs", slug);
}

export async function getDocsBySection(section: string) {
  return (await getDocs()).filter((doc) => doc.data.section === section);
}

export async function renderDoc(doc: Doc) {
  return render(doc);
}
