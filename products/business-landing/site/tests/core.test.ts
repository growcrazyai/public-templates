import assert from "node:assert/strict";
import test from "node:test";
import { organizationJsonLd } from "../src/lib/metadata.ts";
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
    slug: "clean-oiled-timber",
    title: "How to Clean Oiled Timber Without Stripping It",
    description: "A practical finish guide.",
    summary: "Use a mild clean before adding oil.",
    topics: ["workshop-notes"],
  },
  {
    slug: "plan-fitted-alcove",
    title: "How to Plan a Fitted Alcove",
    description: "Measure a useful storage brief.",
    summary: "Start with use, clearances, and uneven walls.",
    topics: ["workshop-notes"],
  },
];

test("search normalizes and ranks title matches", () => {
  assert.equal(normalizeQuery("  OILED   timber "), "oiled timber");
  assert.deepEqual(
    searchRecords(records, "finish").map(({ slug }) => slug),
    ["clean-oiled-timber"],
  );
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("business enquiry and newsletter schemas reject malformed submissions", () => {
  assert.equal(
    contactSchema.safeParse({
      name: "M",
      email: "bad",
      phone: "",
      serviceInterest: "unknown",
      preferredContact: "phone",
      message: "short",
      website: "",
    }).success,
    false,
  );
  assert.equal(
    contactSchema.safeParse({
      name: "Helen",
      email: "helen@example.com",
      phone: "",
      serviceInterest: "fitted-storage",
      preferredContact: "email",
      message: "We need shelves and a low cabinet fitted into one alcove.",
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

test("enquiries are stored with a stable public reference", () => {
  resetEnquiriesForTests();
  const enquiry = storeEnquiry({
    name: "Helen Price",
    email: "helen@example.com",
    phone: "",
    serviceInterest: "fitted-storage",
    preferredContact: "email",
    message: "We need shelves and a low cabinet fitted into one alcove.",
    website: "",
  });
  assert.equal(enquiry.reference, "ENQ-0001");
  assert.equal(enquiry.serviceInterest, "fitted-storage");
  assert.equal(getEnquiryCount(), 1);
});

test("URL helpers preserve one canonical origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("plan-fitted-alcove")),
    "https://rookwoodjoinery.example/articles/plan-fitted-alcove/",
  );
  assert.equal(topicUrl("workshop-notes"), "/topics/workshop-notes/");
});

test("organization metadata is extractable structured data", () => {
  const data = organizationJsonLd();
  assert.equal(data["@type"], "HomeAndConstructionBusiness");
  assert.equal(data.url, "https://rookwoodjoinery.example/");
  assert.deepEqual(data.areaServed, ["Bath", "Bristol", "North Somerset"]);
  assert.equal(data.openingHoursSpecification.length, 5);
});
