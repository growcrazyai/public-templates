import assert from "node:assert/strict";
import test from "node:test";
import { organizationJsonLd, projectJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import {
  contactSchema,
  getQuoteRequestCount,
  resetQuoteRequests,
  storeQuoteRequest,
} from "../src/schemas/contact.ts";
import { newsletterSchema } from "../src/schemas/newsletter.ts";

const records = [
  {
    slug: "positioning",
    title: "What Positioning Needs to Decide",
    description: "Make a useful choice.",
    summary: "Settle an audience, a difference, and credible proof.",
    topics: ["practice"],
  },
  {
    slug: "launch",
    title: "Brief a Useful Launch Site",
    description: "Order a launch around decisions.",
    summary: "Attach evidence to each audience question.",
    topics: ["observation"],
  },
];

test("search normalizes and ranks title matches", () => {
  assert.equal(normalizeQuery("  USEFUL   launch "), "useful launch");
  assert.deepEqual(
    searchRecords(records, "positioning").map(({ slug }) => slug),
    ["positioning"],
  );
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("quote request and newsletter schemas reject malformed submissions", () => {
  assert.equal(
    contactSchema.safeParse({ name: "M", email: "bad", message: "short" })
      .success,
    false,
  );
  assert.equal(
    contactSchema.safeParse({
      name: "Mara Vale",
      email: "mara@example.com",
      organization: "Northline",
      service: "digital-launch",
      budgetBand: "30-60k",
      timeline: "this-quarter",
      message: "We need residents to find the right service route.",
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

test("quote requests are stored with stable references", () => {
  resetQuoteRequests();
  const stored = storeQuoteRequest({
    name: "Nia Campbell",
    email: "nia@example.com",
    organization: "Cairn",
    service: "identity-system",
    budgetBand: "15-30k",
    timeline: "later",
    message: "Our identity no longer fits the work people recognise.",
    website: "",
  });
  assert.equal(stored.reference, "NF-0001");
  assert.equal(getQuoteRequestCount(), 1);
  resetQuoteRequests();
});

test("URL helpers preserve the Nearfield canonical origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("positioning")),
    "https://nearfield.example/articles/positioning/",
  );
  assert.equal(topicUrl("practice"), "/topics/practice/");
});

test("professional service and project metadata are extractable", () => {
  const organization = organizationJsonLd();
  assert.equal(organization["@type"], "ProfessionalService");
  assert.equal(organization.url, "https://nearfield.example/");
  const project = projectJsonLd({
    id: "harbour-room",
    data: {
      title: "Harbour Room",
      description: "A year-round identity for a coastal cultural venue.",
      year: 2026,
    },
  } as never);
  assert.equal(project["@type"], "CreativeWork");
  assert.equal(project.url, "https://nearfield.example/work/harbour-room/");
});
