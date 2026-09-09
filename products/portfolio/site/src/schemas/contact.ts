import { z } from "zod";

export const projectTypes = [
  "identity",
  "editorial",
  "spatial",
  "campaign",
  "not-sure",
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  email: z.email("Use a valid email address."),
  projectType: z.enum(projectTypes, {
    message: "Choose the kind of project you have in mind.",
  }),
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
export type ProjectEnquiry = Omit<ContactInput, "website"> & {
  reference: string;
  receivedAt: string;
};

declare global {
  var __stillroomEnquiries: ProjectEnquiry[] | undefined;
}

const enquiries =
  globalThis.__stillroomEnquiries ?? (globalThis.__stillroomEnquiries = []);

export function storeEnquiry(input: ContactInput): ProjectEnquiry {
  const enquiry = {
    name: input.name,
    email: input.email.toLowerCase(),
    projectType: input.projectType,
    subject: input.subject,
    message: input.message,
    reference: `SR-${String(enquiries.length + 1).padStart(4, "0")}`,
    receivedAt: new Date().toISOString(),
  } satisfies ProjectEnquiry;
  enquiries.push(enquiry);
  return enquiry;
}

export function getEnquiryCount() {
  return enquiries.length;
}

export function resetEnquiriesForTests() {
  enquiries.splice(0, enquiries.length);
}
