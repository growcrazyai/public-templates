import assert from "node:assert/strict";
import test from "node:test";
import { organizationJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import { contactSchema } from "../src/schemas/contact.ts";
import {
  getWaitlistCount,
  joinWaitlist,
  resetWaitlistForTests,
  waitlistSchema,
} from "../src/schemas/waitlist.ts";

const records = [
  {
    slug: "good-handoff",
    title: "What Should a Good Shift Handoff Carry?",
    description: "Define the useful handoff.",
    summary: "Carry open work and decisions.",
    topics: ["shift-handoffs"],
  },
  {
    slug: "last-ten-minutes",
    title: "Why Start With the Last Ten Minutes?",
    description: "Fit the real close.",
    summary: "Make every prompt earn its time.",
    topics: ["shift-handoffs"],
  },
];

test("search normalizes and ranks title matches", () => {
  assert.equal(normalizeQuery("  GOOD   handoff "), "good handoff");
  assert.deepEqual(
    searchRecords(records, "carry").map(({ slug }) => slug),
    ["good-handoff"],
  );
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("contact and waitlist schemas reject malformed submissions", () => {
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
      name: "Samira",
      email: "samira@example.com",
      subject: "A shared handoff",
      message: "The same handoff loses context each week.",
      website: "",
    }).success,
    true,
  );
  assert.equal(
    waitlistSchema.safeParse({ email: "operator@example.com", website: "" })
      .success,
    true,
  );
  assert.equal(
    waitlistSchema.safeParse({ email: "operator", website: "" }).success,
    false,
  );
});

test("URL helpers preserve one canonical origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("good-handoff")),
    "https://daymark.example/articles/good-handoff/",
  );
  assert.equal(topicUrl("shift-handoffs"), "/topics/shift-handoffs/");
});

test("organization metadata is extractable structured data", () => {
  const data = organizationJsonLd();
  assert.equal(data["@type"], "Organization");
  assert.equal(data.url, "https://daymark.example/");
  assert.equal(data.makesOffer.itemOffered.name, "Daymark");
});

test("waitlist count comes from stored entries and duplicate joins are idempotent", () => {
  resetWaitlistForTests();
  assert.equal(getWaitlistCount(), 12);
  assert.deepEqual(joinWaitlist("new.crew@example.com"), {
    added: true,
    count: 13,
  });
  assert.deepEqual(joinWaitlist("NEW.CREW@example.com"), {
    added: false,
    count: 13,
  });
  resetWaitlistForTests();
});
