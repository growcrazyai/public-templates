import assert from "node:assert/strict";
import test from "node:test";
import { eventJsonLd, organizationJsonLd } from "../src/lib/metadata.ts";
import { normalizeQuery, searchRecords } from "../src/lib/search.ts";
import { absoluteUrl, articleUrl, topicUrl } from "../src/lib/urls.ts";
import {
  getRsvpAvailability,
  resetRsvps,
  rsvpSchema,
  storeRsvp,
} from "../src/schemas/contact.ts";
import { newsletterSchema } from "../src/schemas/newsletter.ts";

const records = [
  {
    slug: "travel",
    title: "Getting to The Briggait",
    description: "Travel and arrival details.",
    summary: "Rail, bus, bike, and step-free access.",
    topics: ["stewardship"],
  },
  {
    slug: "clinic",
    title: "What to Bring to the Field Clinic",
    description: "Prepare one handover.",
    summary: "Names can stay out of the room.",
    topics: ["observation"],
  },
];

test("search normalizes and ranks event update titles", () => {
  assert.equal(normalizeQuery("  FIELD   clinic "), "field clinic");
  assert.deepEqual(
    searchRecords(records, "Briggait").map(({ slug }) => slug),
    ["travel"],
  );
  assert.deepEqual(searchRecords(records, "x"), []);
});

test("RSVP and newsletter schemas reject malformed submissions", () => {
  assert.equal(
    rsvpSchema.safeParse({ name: "M", email: "bad" }).success,
    false,
  );
  assert.equal(
    rsvpSchema.safeParse({
      name: "Mina Cole",
      email: "mina@example.com",
      attendance: "in-person",
      accessNeeds: "Step-free route, please.",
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

test("near-capacity RSVP state accepts final seats, deduplicates, and becomes full", () => {
  resetRsvps();
  assert.deepEqual(getRsvpAvailability(), {
    capacity: 120,
    reserved: 118,
    remaining: 2,
    full: false,
    storedRsvps: 0,
  });
  const first = storeRsvp({
    name: "Ari Bell",
    email: "ari@example.com",
    attendance: "in-person",
    accessNeeds: "",
    website: "",
  });
  assert.equal(first.status, "stored");
  if (first.status === "stored") assert.equal(first.rsvp.reference, "LD-0119");
  assert.equal(
    storeRsvp({
      name: "Ari Bell",
      email: "ARI@example.com",
      attendance: "in-person",
      accessNeeds: "",
      website: "",
    }).status,
    "duplicate",
  );
  storeRsvp({
    name: "Bea Moss",
    email: "bea@example.com",
    attendance: "in-person",
    accessNeeds: "",
    website: "",
  });
  assert.equal(getRsvpAvailability().remaining, 0);
  assert.equal(
    storeRsvp({
      name: "Cal Noor",
      email: "cal@example.com",
      attendance: "in-person",
      accessNeeds: "",
      website: "",
    }).status,
    "full",
  );
  assert.equal(
    storeRsvp({
      name: "Cal Noor",
      email: "cal@example.com",
      attendance: "livestream",
      accessNeeds: "",
      website: "",
    }).status,
    "stored",
  );
  resetRsvps();
});

test("URL helpers preserve the Lattice Day origin and trailing slashes", () => {
  assert.equal(
    absoluteUrl(articleUrl("travel")),
    "https://latticeday.example/articles/travel/",
  );
  assert.equal(topicUrl("practice"), "/topics/practice/");
});

test("event metadata carries date, venue, and free limited offer", () => {
  assert.equal(organizationJsonLd().name, "Lattice Day");
  const event = eventJsonLd(2);
  assert.equal(event["@type"], "Event");
  assert.equal(event.startDate, "2026-11-12T09:00:00+00:00");
  assert.equal(event.location.name, "The Briggait");
  assert.equal(event.offers.price, "0");
  assert.equal(
    event.offers.availability,
    "https://schema.org/LimitedAvailability",
  );
  assert.equal(
    eventJsonLd(0).offers.availability,
    "https://schema.org/SoldOut",
  );
});
