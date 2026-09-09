import assert from "node:assert/strict";
import test from "node:test";
import { organizationJsonLd, projectJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import {
  contactSchema,
  getEnquiryCount,
  resetEnquiriesForTests,
  storeEnquiry,
} from "../src/schemas/contact.ts";
import { newsletterSchema } from "../src/schemas/newsletter.ts";

const records = [
  {
    slug: "read-the-room",
    title: "Read the Room Before Drawing the Sign",
    description: "Observe arrival and hesitation.",
    summary: "Follow real journeys before drawing.",
    topics: ["observation"],
  },
  {
    slug: "template-disappear",
    title: "When Should a Design Template Disappear?",
    description: "Keep hierarchy steady.",
    summary: "Fix repeated production decisions.",
    topics: ["practice"],
  },
];

test("search normalizes and ranks title matches", () => {
  assert.equal(normalizeQuery("  DESIGN   template "), "design template");
  assert.deepEqual(
    searchRecords(records, "template").map(({ slug }) => slug),
    ["template-disappear"],
  );
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("typed project enquiries and newsletter submissions are validated", () => {
  assert.equal(
    contactSchema.safeParse({
      name: "M",
      email: "bad",
      projectType: "unknown",
      subject: "Hi",
      message: "short",
      website: "",
    }).success,
    false,
  );
  assert.equal(
    contactSchema.safeParse({
      name: "Ana Bell",
      email: "ana@example.com",
      projectType: "identity",
      subject: "A new public room",
      message: "We need an identity and wayfinding system for a shared room.",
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

test("enquiries are stored with project type and a stable reference", () => {
  resetEnquiriesForTests();
  const enquiry = storeEnquiry({
    name: "Ana Bell",
    email: "ANA@example.com",
    projectType: "spatial",
    subject: "A new public room",
    message: "We need an identity and wayfinding system for a shared room.",
    website: "",
  });
  assert.equal(enquiry.reference, "SR-0001");
  assert.equal(enquiry.projectType, "spatial");
  assert.equal(enquiry.email, "ana@example.com");
  assert.equal(getEnquiryCount(), 1);
});

test("URL helpers preserve the Stillroom origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("template-disappear")),
    "https://stillroom.example/articles/template-disappear/",
  );
  assert.equal(topicUrl("practice"), "/topics/practice/");
});

test("organization and project metadata are extractable structured data", () => {
  const organization = organizationJsonLd();
  assert.equal(organization["@type"], "Organization");
  assert.equal(organization.url, "https://stillroom.example/");
  const project = projectJsonLd({
    id: "assembly-atlas",
    data: {
      title: "Assembly Atlas",
      description: "A wayfinding language for a civic workshop and its rooms.",
      year: 2026,
      clientType: "Civic workshop",
    },
  } as Parameters<typeof projectJsonLd>[0]);
  assert.equal(project["@type"], "CreativeWork");
  assert.equal(project.url, "https://stillroom.example/work/assembly-atlas/");
});
