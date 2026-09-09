import { z } from "zod";

export const waitlistSchema = z.object({
  email: z.email("Use a valid email address."),
  website: z
    .string()
    .max(0, "Automated submission rejected.")
    .optional()
    .default(""),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

type WaitlistEntry = { email: string; joinedAt: string };
const seededEntries: WaitlistEntry[] = [
  { email: "nora@harborhouse.example", joinedAt: "2026-08-11T09:12:00.000Z" },
  { email: "emil@northbank.example", joinedAt: "2026-08-12T14:30:00.000Z" },
  { email: "jo@lanternroom.example", joinedAt: "2026-08-14T07:48:00.000Z" },
  { email: "sana@ridgeworks.example", joinedAt: "2026-08-17T18:04:00.000Z" },
  { email: "marc@waypointcrew.example", joinedAt: "2026-08-20T10:21:00.000Z" },
  { email: "inez@eastgate.example", joinedAt: "2026-08-23T16:42:00.000Z" },
  { email: "avi@smallhours.example", joinedAt: "2026-08-27T06:55:00.000Z" },
  { email: "robin@yardline.example", joinedAt: "2026-08-29T12:10:00.000Z" },
  { email: "leah@brasskey.example", joinedAt: "2026-08-31T20:16:00.000Z" },
  { email: "ken@afterlight.example", joinedAt: "2026-09-01T08:38:00.000Z" },
  { email: "mira@crossinghall.example", joinedAt: "2026-09-02T15:27:00.000Z" },
  { email: "theo@redhookworks.example", joinedAt: "2026-09-03T05:44:00.000Z" },
];

type WaitlistGlobal = typeof globalThis & {
  __daymarkWaitlistEntries?: Map<string, WaitlistEntry>;
};

function entries() {
  const scope = globalThis as WaitlistGlobal;
  scope.__daymarkWaitlistEntries ??= new Map(
    seededEntries.map((entry) => [entry.email, entry]),
  );
  return scope.__daymarkWaitlistEntries;
}

export function getWaitlistCount() {
  return entries().size;
}

export function joinWaitlist(email: string) {
  const normalized = email.trim().toLowerCase();
  const existing = entries().has(normalized);
  if (!existing)
    entries().set(normalized, {
      email: normalized,
      joinedAt: new Date().toISOString(),
    });
  return { added: !existing, count: entries().size };
}

export function resetWaitlistForTests() {
  const scope = globalThis as WaitlistGlobal;
  scope.__daymarkWaitlistEntries = new Map(
    seededEntries.map((entry) => [entry.email, entry]),
  );
}
