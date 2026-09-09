import { AppError } from "../errors/app-error.js";
import type { SellerRepository } from "./repository.js";

export function createSellerService(repository: SellerRepository) {
  return {
    list: () => repository.list(),
    async get(id: string) { const seller = await repository.get(id); if (!seller) throw new AppError(404, "SELLER_NOT_FOUND", "Seller not found."); return seller; },
  };
}
export type SellerService = ReturnType<typeof createSellerService>;
