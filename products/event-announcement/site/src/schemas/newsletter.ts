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
