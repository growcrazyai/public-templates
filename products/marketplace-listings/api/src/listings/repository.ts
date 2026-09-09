import type { Db } from "mongodb";

import { AppError } from "../errors/app-error.js";
import { mutateMarketplace, readMarketplace, type MarketplaceData, type MemoryMarketplaceState } from "../enquiries/repository.js";
import type { Listing, ListListingsQuery, UpdateListingInput } from "./schema.js";

export type ListingsPage = { data: Listing[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface ListingRepository { list(query: ListListingsQuery): Promise<ListingsPage>; get(id: string): Promise<Listing | null>; update(id: string, input: UpdateListingInput): Promise<Listing | null>; }

export function createMemoryListingRepository(state: MemoryMarketplaceState): ListingRepository {
  return makeRepository(() => structuredClone(state.data), async (change) => { const next = structuredClone(state.data); const result = change(next); next.revision += 1; state.data = next; return structuredClone(result); });
}
export function createMongoListingRepository(database: Db): ListingRepository { return makeRepository(() => readMarketplace(database), (change) => mutateMarketplace(database, change)); }

function makeRepository(read: () => MarketplaceData | Promise<MarketplaceData>, mutate: <T>(change: (state: MarketplaceData) => T) => Promise<T>): ListingRepository {
  return {
    async list(query) {
      const state = await read();
      const needle = query.q.toLocaleLowerCase();
      const items = state.listings.filter((item) =>
        (!needle || `${item.title} ${item.description}`.toLocaleLowerCase().includes(needle)) &&
        (!query.category || item.category === query.category) && (!query.status || item.status === query.status) &&
        (!query.sellerId || item.sellerId === query.sellerId) && item.priceCents >= query.minPrice && item.priceCents <= query.maxPrice,
      );
      items.sort(query.sort === "price-asc" ? (left, right) => left.priceCents - right.priceCents : query.sort === "price-desc" ? (left, right) => right.priceCents - left.priceCents : (left, right) => right.createdAt.localeCompare(left.createdAt));
      const pageSize = 12;
      const start = (query.page - 1) * pageSize;
      return { data: structuredClone(items.slice(start, start + pageSize)), pageInfo: { page: query.page, pageSize, total: items.length, hasNext: start + pageSize < items.length } };
    },
    async get(id) { const state = await read(); return structuredClone(state.listings.find((item) => item.id === id) ?? null); },
    update(id, input) {
      return mutate((state) => {
        const listing = state.listings.find((item) => item.id === id);
        if (!listing) return null;
        if (listing.updatedAt !== input.updatedAt) throw new AppError(409, "LISTING_CONFLICT", "This listing changed after you opened it. Load the current listing and try again.");
        Object.assign(listing, input, { updatedAt: "2026-09-03T16:30:00.000Z" });
        return listing;
      });
    },
  };
}
