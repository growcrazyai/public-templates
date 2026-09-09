import type { Db } from "mongodb";

import { readMarketplace, type MemoryMarketplaceState } from "../enquiries/repository.js";
import type { Seller } from "./schema.js";

export interface SellerRepository { list(): Promise<Seller[]>; get(id: string): Promise<Seller | null>; }
export function createMemorySellerRepository(state: MemoryMarketplaceState): SellerRepository { return makeRepository(() => structuredClone(state.data)); }
export function createMongoSellerRepository(database: Db): SellerRepository { return makeRepository(() => readMarketplace(database)); }
function makeRepository(read: () => MemoryMarketplaceState["data"] | Promise<MemoryMarketplaceState["data"]>): SellerRepository {
  return {
    async list() { const state = await read(); return structuredClone(state.sellers.toSorted((left, right) => right.ratingAverage - left.ratingAverage)); },
    async get(id) { const state = await read(); return structuredClone(state.sellers.find((item) => item.id === id) ?? null); },
  };
}
