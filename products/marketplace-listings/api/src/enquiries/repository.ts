import { ObjectId, type Db } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { Listing } from "../listings/schema.js";
import type { Seller } from "../sellers/schema.js";
import type { CreateEnquiryInput, Enquiry, ListEnquiriesQuery, UpdateOfferStatusInput } from "./schema.js";

export type MarketplaceData = { revision: number; sellers: Seller[]; listings: Listing[]; enquiries: Enquiry[] };
export type MemoryMarketplaceState = { data: MarketplaceData };
export type EnquiriesPage = { data: Enquiry[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };

export interface EnquiryRepository {
  list(query: ListEnquiriesQuery): Promise<EnquiriesPage>;
  get(id: string): Promise<Enquiry | null>;
  create(input: CreateEnquiryInput): Promise<Enquiry>;
  updateStatus(id: string, input: UpdateOfferStatusInput): Promise<Enquiry | null>;
}

export function createMemoryMarketplaceState(initial: MarketplaceData): MemoryMarketplaceState {
  return { data: structuredClone(initial) };
}

export function createMemoryEnquiryRepository(state: MemoryMarketplaceState): EnquiryRepository {
  let sequence = 0;
  return makeRepository(
    () => structuredClone(state.data),
    async (change) => {
      const next = structuredClone(state.data);
      const result = change(next);
      next.revision += 1;
      state.data = next;
      return structuredClone(result);
    },
    () => objectId(0x75d000000000000000000000n + BigInt(++sequence)),
  );
}

export function createMongoEnquiryRepository(database: Db): EnquiryRepository {
  return makeRepository(() => readMarketplace(database), (change) => mutateMarketplace(database, change), () => new ObjectId().toHexString());
}

function makeRepository(
  read: () => MarketplaceData | Promise<MarketplaceData>,
  mutate: <T>(change: (state: MarketplaceData) => T) => Promise<T>,
  nextId: () => string,
): EnquiryRepository {
  return {
    async list(query) {
      const state = await read();
      const items = state.enquiries
        .filter((item) => (!query.sellerId || item.sellerId === query.sellerId) && (!query.status || item.status === query.status))
        .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt));
      const pageSize = 10;
      const start = (query.page - 1) * pageSize;
      return { data: structuredClone(items.slice(start, start + pageSize)), pageInfo: { page: query.page, pageSize, total: items.length, hasNext: start + pageSize < items.length } };
    },
    async get(id) {
      const state = await read();
      return structuredClone(state.enquiries.find((item) => item.id === id) ?? null);
    },
    create(input) {
      return mutate((state) => {
        const listing = state.listings.find((item) => item.id === input.listingId);
        if (!listing) throw new AppError(404, "LISTING_NOT_FOUND", "Listing not found.");
        if (listing.status !== "active") throw new AppError(409, "LISTING_UNAVAILABLE", "This listing is not accepting enquiries.");
        const now = "2026-09-03T15:00:00.000Z";
        const enquiry: Enquiry = { id: nextId(), ...input, sellerId: listing.sellerId, listingTitle: listing.title, status: "pending", createdAt: now, updatedAt: now };
        state.enquiries.push(enquiry);
        return enquiry;
      });
    },
    updateStatus(id, input) {
      return mutate((state) => {
        const enquiry = state.enquiries.find((item) => item.id === id);
        if (!enquiry) return null;
        if (enquiry.updatedAt !== input.updatedAt) throw new AppError(409, "ENQUIRY_CONFLICT", "This enquiry changed after you opened it. Load the current enquiry and try again.");
        if (enquiry.status !== "pending") throw new AppError(409, "OFFER_RESOLVED", "This offer has already been resolved.");
        const listing = state.listings.find((item) => item.id === enquiry.listingId);
        if (!listing) throw new AppError(404, "LISTING_NOT_FOUND", "Listing not found.");
        if (input.status === "accepted") {
          if (listing.status === "sold") throw new AppError(409, "LISTING_SOLD", "This listing has already sold.");
          if (listing.status !== "active") throw new AppError(409, "LISTING_UNAVAILABLE", "Only active listings can accept an offer.");
          listing.status = "sold";
          listing.updatedAt = "2026-09-03T16:00:00.000Z";
        }
        enquiry.status = input.status;
        enquiry.updatedAt = "2026-09-03T16:00:00.000Z";
        return enquiry;
      });
    },
  };
}

type MarketplaceDocument = MarketplaceData & { _id: "marketplace" };
export async function readMarketplace(database: Db): Promise<MarketplaceData> {
  const document = await database.collection<MarketplaceDocument>("marketplace_state").findOne({ _id: "marketplace" });
  if (!document) throw new Error("marketplace state is not seeded");
  const { _id: _ignored, ...data } = document;
  return data;
}

export async function mutateMarketplace<T>(database: Db, change: (state: MarketplaceData) => T): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await readMarketplace(database);
    const next = structuredClone(current);
    const result = change(next);
    const revision = current.revision + 1;
    const update = await database.collection<MarketplaceDocument>("marketplace_state").replaceOne(
      { _id: "marketplace", revision: current.revision },
      { ...next, revision },
    );
    if (update.modifiedCount === 1) return structuredClone(result);
  }
  throw new AppError(409, "MARKETPLACE_CONFLICT", "The marketplace changed during this request. Try again.");
}

function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
