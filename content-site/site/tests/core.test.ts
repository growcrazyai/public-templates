import assert from "node:assert/strict";
import test from "node:test";
import { organizationJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import { contactSchema } from "../src/schemas/contact.ts";
import { newsletterSchema } from "../src/schemas/newsletter.ts";

const records = [
  {
    slug: "repair-map",
    title: "Draw Maps That Invite Repair",
    description: "Map system seams.",
    summary: "A reversible repair.",
    topics: ["stewardship"],
  },
  {
    slug: "listening-post",
    title: "Build a Listening Post",
    description: "Observe useful signals.",
    summary: "Pair measures with accounts.",
    topics: ["observation"],
  },
];

test("search normalizes and ranks title matches", () => {
  assert.equal(normalizeQuery("  REPAIR   map "), "repair map");
  assert.deepEqual(
    searchRecords(records, "repair").map(({ slug }) => slug),
    ["repair-map"],
  );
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
      subject: "A shared handoff",
      message: "The same handoff loses context each week.",
      website: "",
    }).success,
    true,
  );
  assert.equal(
    newsletterSchema.safeParse({ email: "reader@example.com", website: "" })
      .success,
    true,
  );
  assert.equal(
    newsletterSchema.safeParse({ email: "reader", website: "" }).success,
    false,
  );
});

test("URL helpers preserve one canonical origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("repair-map")),
    "https://fieldnotes.example/articles/repair-map/",
  );
  assert.equal(topicUrl("practice"), "/topics/practice/");
});

test("organization metadata is extractable structured data", () => {
  const data = organizationJsonLd();
  assert.equal(data["@type"], "Organization");
  assert.equal(data.url, "https://fieldnotes.example/");
});
