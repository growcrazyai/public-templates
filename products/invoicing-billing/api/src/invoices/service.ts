import { AppError } from "../errors/app-error.js";
import type { InvoiceRepository } from "./repository.js";
import type { CreateInvoiceInput, ListInvoicesQuery } from "./schema.js";
export function createInvoiceService(repository: InvoiceRepository) {
  const get = async (id: string) => {
    const value = await repository.get(id);
    if (!value)
      throw new AppError(404, "INVOICE_NOT_FOUND", "Invoice not found.");
    return value;
  };
  return {
    async list(query: ListInvoicesQuery) {
      const data = await repository.list(query);
      return {
        data,
        pageInfo: {
          page: 1,
          pageSize: data.length,
          total: data.length,
          hasNext: false,
        },
      };
    },
    get,
    create(input: CreateInvoiceInput) {
      return repository.create(input);
    },
    async issue(id: string) {
      const value = await repository.issue(id);
      if (!value)
        throw new AppError(404, "INVOICE_NOT_FOUND", "Invoice not found.");
      return value;
    },
    async void(id: string) {
      const value = await repository.void(id);
      if (!value)
        throw new AppError(404, "INVOICE_NOT_FOUND", "Invoice not found.");
      return value;
    },
  };
}
export type InvoiceService = ReturnType<typeof createInvoiceService>;
