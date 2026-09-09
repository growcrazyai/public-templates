import {
  getCollection,
  getEntry,
  render,
  type CollectionEntry,
} from "astro:content";

export type Article = CollectionEntry<"articles">;
export type Author = CollectionEntry<"authors">;
export type Topic = CollectionEntry<"topics">;
export type Issue = CollectionEntry<"issues">;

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

export async function getIssues() {
  return (await getCollection("issues")).sort(
    (a, b) => b.data.number - a.data.number,
  );
}

export async function getTopic(id: string) {
  return getEntry("topics", id);
}

export async function getArticlesByTopic(topic: string) {
  return (await getArticles()).filter(({ data }) =>
    data.topics.includes(topic),
  );
}

export async function getArticlesByAuthor(author: string) {
  return (await getArticles()).filter(({ data }) => data.author === author);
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
