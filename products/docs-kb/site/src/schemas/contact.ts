import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  email: z.email("Use a valid email address."),
  subject: z.string().trim().min(4, "Add a short subject.").max(120),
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
