import { z } from "zod";

export const serviceIds = [
  "positioning-sprint",
  "identity-system",
  "digital-launch",
  "campaign-toolkit",
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  email: z.email("Use a valid email address."),
  organization: z.string().trim().max(100).optional().default(""),
  service: z.enum(serviceIds, {
    error: "Choose the service closest to the brief.",
  }),
  budgetBand: z.enum(
    ["under-15k", "15-30k", "30-60k", "60k-plus", "not-sure"],
    {
      error: "Choose a budget range.",
    },
  ),
  timeline: z.enum(["within-8-weeks", "this-quarter", "later", "not-sure"], {
    error: "Choose an expected timeline.",
  }),
  message: z
    .string()
    .trim()
    .min(20, "Add a little more detail (20 characters minimum).")
    .max(2000),
  website: z
    .string()
    .max(0, "Automated submission rejected.")
    .optional()
    .default(""),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type QuoteRequest = Omit<ContactInput, "website"> & {
  reference: string;
  createdAt: string;
};

const store = globalThis as typeof globalThis & {
  nearfieldRequests?: QuoteRequest[];
};

function requests() {
  return (store.nearfieldRequests ??= []);
}

export function storeQuoteRequest(input: ContactInput): QuoteRequest {
  const { website: _website, ...request } = input;
  const stored = {
    ...request,
    reference: `NF-${String(requests().length + 1).padStart(4, "0")}`,
    createdAt: new Date().toISOString(),
  };
  requests().push(stored);
  return stored;
}

export function getQuoteRequestCount() {
  return requests().length;
}

export function resetQuoteRequests() {
  store.nearfieldRequests = [];
}
