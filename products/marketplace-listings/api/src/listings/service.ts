import { AppError } from "../errors/app-error.js";
import type { ListingRepository } from "./repository.js";
import type { ListListingsQuery, UpdateListingInput } from "./schema.js";

export function createListingService(repository: ListingRepository) {
  async function get(id: string) { const listing = await repository.get(id); if (!listing) throw new AppError(404, "LISTING_NOT_FOUND", "Listing not found."); return listing; }
  return { list: (query: unknown) => repository.list(query as ListListingsQuery), get, async update(id: string, input: UpdateListingInput) { const listing = await repository.update(id, input); if (!listing) throw new AppError(404, "LISTING_NOT_FOUND", "Listing not found."); return listing; } };
}
export type ListingService = ReturnType<typeof createListingService>;
