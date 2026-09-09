export type SearchRecord = {
  slug: string;
  title: string;
  description: string;
  summary: string;
  section: string;
  sectionTitle: string;
  href: string;
  kind: "doc" | "changelog";
};

export function normalizeQuery(query: string) {
  return query.trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
}

export function searchRecords(
  records: SearchRecord[],
  rawQuery: string,
  limit = 12,
) {
  const query = normalizeQuery(rawQuery);
  if (query.length < 2) return [];
  const terms = query.split(" ");
  return records
    .map((record) => {
      const title = record.title.toLocaleLowerCase("en-US");
      const corpus =
        `${title} ${record.description} ${record.summary} ${record.sectionTitle}`.toLocaleLowerCase(
          "en-US",
        );
      const score = terms.reduce(
        (total, term) =>
          total +
          (title.includes(term) ? 5 : 0) +
          (record.sectionTitle.toLocaleLowerCase("en-US").includes(term)
            ? 2
            : 0) +
          (corpus.includes(term) ? 1 : 0),
        0,
      );
      return { record, score };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.record.title.localeCompare(b.record.title),
    )
    .slice(0, limit)
    .map(({ record }) => record);
}
