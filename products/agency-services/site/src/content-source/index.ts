import {
  getCollection,
  getEntry,
  render,
  type CollectionEntry,
} from "astro:content";

export type Article = CollectionEntry<"articles">;
export type Author = CollectionEntry<"authors">;
export type Topic = CollectionEntry<"topics">;
export type Service = CollectionEntry<"services">;
export type Project = CollectionEntry<"projects">;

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

export async function getServices() {
  return (await getCollection("services")).sort(
    (a, b) => a.data.order - b.data.order,
  );
}

export async function getService(slug: string) {
  return getEntry("services", slug);
}

export async function renderService(service: Service) {
  return render(service);
}

export async function getProjects() {
  return (await getCollection("projects")).sort(
    (a, b) => a.data.order - b.data.order,
  );
}

export async function getProject(slug: string) {
  return getEntry("projects", slug);
}

export async function getFeaturedProjects() {
  return (await getProjects()).filter(({ data }) => data.featured);
}

export async function renderProject(project: Project) {
  return render(project);
}
