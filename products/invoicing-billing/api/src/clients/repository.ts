import type { Db } from "mongodb";
import {
  readBilling,
  type MemoryBillingState,
} from "../invoices/repository.js";
import type { Client } from "./schema.js";
export interface ClientRepository {
  list(): Promise<Client[]>;
  get(id: string): Promise<Client | null>;
}
const make = (
  read: () => ReturnType<typeof readBilling> | MemoryBillingState["data"],
): ClientRepository => ({
  async list() {
    return structuredClone((await read()).clients);
  },
  async get(id) {
    return structuredClone(
      (await read()).clients.find((client) => client.id === id) ?? null,
    );
  },
});
export const createMemoryClientRepository = (state: MemoryBillingState) =>
  make(() => state.data);
export const createMongoClientRepository = (database: Db) =>
  make(() => readBilling(database));
