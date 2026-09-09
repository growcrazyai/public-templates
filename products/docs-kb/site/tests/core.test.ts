import assert from "node:assert/strict";
import test from "node:test";
import { faqJsonLd, organizationJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import { contactSchema } from "../src/schemas/contact.ts";
import { newsletterSchema } from "../src/schemas/newsletter.ts";

const records = [
  {
    slug: "guides/import-records",
    title: "Import existing records",
    description: "Prepare a comma-separated file and preview every row.",
    summary: "Map fields and correct rejected rows before committing records.",
    section: "guides",
    sectionTitle: "Guides",
    href: "/docs/guides/import-records/",
    kind: "doc" as const,
  },
  {
    slug: "reference/data-formats",
    title: "Import and export data formats",
    description: "Use accepted date, status, CSV, and JSON representations.",
    summary: "Dates use ISO forms and identifiers remain strings.",
    section: "reference",
    sectionTitle: "Reference",
    href: "/docs/reference/data-formats/",
    kind: "doc" as const,
  },
];

test("search normalizes, ranks, and retains section metadata", () => {
  assert.equal(normalizeQuery("  IMPORT   records "), "import records");
  const results = searchRecords(records, "import");
  assert.deepEqual(
    results.map(({ slug }) => slug),
    ["reference/data-formats", "guides/import-records"],
  );
  assert.equal(results[0]?.sectionTitle, "Reference");
  assert.equal(results[1]?.sectionTitle, "Guides");
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("contact and newsletter schemas reject malformed submissions", () => {
  assert.equal(
    contactSchema.safeParse({
      name: "M",
      email: "bad",
      subject: "Hi",
      message: "short",
      website: "",
    }).success,
    false,
  );
  assert.equal(
    contactSchema.safeParse({
      name: "Mara",
      email: "mara@example.com",
      subject: "Import preview question",
      message: "The third row reports an owner email I cannot identify.",
      website: "",
    }).success,
    true,
  );
  assert.equal(
    newsletterSchema.safeParse({ email: "reader@example.com", website: "" })
      .success,
    true,
  );
});

test("URL helpers preserve the Cairn Help origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("import-preview")),
    "https://help.cairn.example/articles/import-preview/",
  );
  assert.equal(topicUrl("practice"), "/topics/practice/");
});

test("organization and FAQ metadata are extractable structured data", () => {
  const organization = organizationJsonLd();
  assert.equal(organization["@type"], "Organization");
  assert.equal(organization.url, "https://help.cairn.example/");
  const faq = faqJsonLd([
    {
      question: "Why did the sign-in link expire?",
      answer: "Links expire after twenty minutes or after their first use.",
    },
    {
      question: "Can I request another link?",
      answer: "Yes. Request one new link and ignore all earlier messages.",
    },
  ]);
  assert.equal(faq["@type"], "FAQPage");
  assert.equal(faq.mainEntity.length, 2);
});
