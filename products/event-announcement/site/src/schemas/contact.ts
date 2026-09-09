import { z } from "zod";
import { eventConfig } from "../config/site.ts";

export const rsvpSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  email: z.email("Use a valid email address."),
  attendance: z.enum(["in-person", "livestream"], {
    error: "Choose how you will attend.",
  }),
  accessNeeds: z.string().trim().max(500).optional().default(""),
  website: z
    .string()
    .max(0, "Automated submission rejected.")
    .optional()
    .default(""),
});

export const contactSchema = rsvpSchema;
export type RsvpInput = z.infer<typeof rsvpSchema>;
export type StoredRsvp = Omit<RsvpInput, "website"> & {
  reference: string;
  createdAt: string;
};

const store = globalThis as typeof globalThis & { latticeRsvps?: StoredRsvp[] };

function rsvps() {
  return (store.latticeRsvps ??= []);
}

export function getRsvpAvailability() {
  const newInPerson = rsvps().filter(
    ({ attendance }) => attendance === "in-person",
  ).length;
  const reserved = eventConfig.seededReserved + newInPerson;
  const remaining = Math.max(0, eventConfig.capacity - reserved);
  return {
    capacity: eventConfig.capacity,
    reserved,
    remaining,
    full: remaining === 0,
    storedRsvps: rsvps().length,
  };
}

export function storeRsvp(
  input: RsvpInput,
): { status: "stored" | "duplicate"; rsvp: StoredRsvp } | { status: "full" } {
  const duplicate = rsvps().find(
    ({ email }) => email.toLowerCase() === input.email.toLowerCase(),
  );
  if (duplicate) return { status: "duplicate", rsvp: duplicate };
  if (input.attendance === "in-person" && getRsvpAvailability().full)
    return { status: "full" };
  const { website: _website, ...details } = input;
  const rsvp = {
    ...details,
    reference: `LD-${String(eventConfig.seededReserved + rsvps().length + 1).padStart(4, "0")}`,
    createdAt: new Date().toISOString(),
  };
  rsvps().push(rsvp);
  return { status: "stored", rsvp };
}

export function resetRsvps() {
  store.latticeRsvps = [];
}
