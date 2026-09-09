import { AppError } from "../errors/app-error.js";
import type { ContactRepository } from "./repository.js";
import type { ListContactsQuery } from "./schema.js";

export function createContactService(repository: ContactRepository) { return { list: (query: ListContactsQuery) => repository.list(query), async get(id: string) { const item = await repository.get(id); if (!item) throw new AppError(404, "CONTACT_NOT_FOUND", "Contact not found."); return item; } }; }
export type ContactService = ReturnType<typeof createContactService>;
