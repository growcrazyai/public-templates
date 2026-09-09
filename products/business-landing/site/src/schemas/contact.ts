import { z } from "zod";

export const contactSchema = z
  .object({
    name: z.string().trim().min(2, "Tell us your name.").max(80),
    email: z.email("Use a valid email address."),
    phone: z.string().trim().max(30).optional().default(""),
    serviceInterest: z.enum(
      ["fitted-storage", "kitchens", "repairs", "something-else"],
      { message: "Choose the service you are interested in." },
    ),
    preferredContact: z.enum(["email", "phone"], {
      message: "Choose how you would like us to reply.",
    }),
    message: z
      .string()
      .trim()
      .min(20, "Tell us a little about the room or repair.")
      .max(2000),
    website: z
      .string()
      .max(0, "Automated submission rejected.")
      .optional()
      .default(""),
  })
  .superRefine((value, context) => {
    if (value.preferredContact === "phone" && value.phone.length < 7)
      context.addIssue({
        code: "custom",
        path: ["phone"],
        message: "Add a phone number if you prefer a call.",
      });
  });

export type ContactInput = z.infer<typeof contactSchema>;

export type Enquiry = Omit<ContactInput, "website"> & {
  reference: string;
  receivedAt: string;
};

declare global {
  var __rookwoodEnquiries: Enquiry[] | undefined;
}

const enquiries =
  globalThis.__rookwoodEnquiries ?? (globalThis.__rookwoodEnquiries = []);

export function storeEnquiry(input: ContactInput): Enquiry {
  const enquiry = {
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    serviceInterest: input.serviceInterest,
    preferredContact: input.preferredContact,
    message: input.message,
    reference: `ENQ-${String(enquiries.length + 1).padStart(4, "0")}`,
    receivedAt: new Date().toISOString(),
  } satisfies Enquiry;
  enquiries.push(enquiry);
  return enquiry;
}

export function getEnquiryCount() {
  return enquiries.length;
}

export function resetEnquiriesForTests() {
  enquiries.splice(0, enquiries.length);
}
