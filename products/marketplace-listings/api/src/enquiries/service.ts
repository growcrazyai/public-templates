import { AppError } from "../errors/app-error.js";
import type { EnquiryRepository } from "./repository.js";
import type { CreateEnquiryInput, ListEnquiriesQuery, UpdateOfferStatusInput } from "./schema.js";

export function createEnquiryService(repository: EnquiryRepository) {
  async function get(id: string) { const enquiry = await repository.get(id); if (!enquiry) throw new AppError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found."); return enquiry; }
  return {
    list: (query: unknown) => repository.list(query as ListEnquiriesQuery), get,
    create: (input: CreateEnquiryInput) => repository.create(input),
    async updateStatus(id: string, input: UpdateOfferStatusInput) { const enquiry = await repository.updateStatus(id, input); if (!enquiry) throw new AppError(404, "ENQUIRY_NOT_FOUND", "Enquiry not found."); return enquiry; },
  };
}
export type EnquiryService = ReturnType<typeof createEnquiryService>;
