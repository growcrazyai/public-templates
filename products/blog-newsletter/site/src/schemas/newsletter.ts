import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.email("Use a valid email address."),
  website: z
    .string()
    .max(0, "Automated submission rejected.")
    .optional()
    .default(""),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;

export type Subscriber = {
  email: string;
  joinedAt: string;
};

declare global {
  var __commonMeasureSubscribers: Map<string, Subscriber> | undefined;
}

const subscribers =
  globalThis.__commonMeasureSubscribers ??
  (globalThis.__commonMeasureSubscribers = new Map());

export function joinNewsletter(input: NewsletterInput) {
  const email = input.email.trim().toLowerCase();
  const existing = subscribers.get(email);
  if (existing) return { subscriber: existing, joined: false } as const;
  const subscriber = { email, joinedAt: new Date().toISOString() };
  subscribers.set(email, subscriber);
  return { subscriber, joined: true } as const;
}

export function getSubscriberCount() {
  return subscribers.size;
}

export function resetSubscribersForTests() {
  subscribers.clear();
}
