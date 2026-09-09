export const siteConfig = {
  name: "Lattice Day",
  shortName: "Lattice",
  description: "One day for people who make public and shared services work.",
  url: "https://latticeday.example",
  locale: "en-GB",
  email: "hello@latticeday.example",
  organization: {
    name: "Lattice Day",
    description:
      "A one-day practitioners' conference in Glasgow for people improving public and shared services.",
  },
} as const;

export const eventConfig = {
  name: "Lattice Day 2026",
  promise: "One day for people who make public and shared services work.",
  dateLabel: "Thursday 12 November 2026",
  start: "2026-11-12T09:00:00+00:00",
  end: "2026-11-12T17:30:00+00:00",
  venue: "The Briggait",
  street: "141 Bridgegate",
  city: "Glasgow",
  postcode: "G1 5HZ",
  country: "GB",
  capacity: 120,
  seededReserved: 118,
} as const;
