import type { Collection, WithId } from "mongodb";
import type { BookingService } from "./schema.js";
export interface ServiceRepository { list(): Promise<BookingService[]>; getBySlug(slug: string): Promise<BookingService | null> }
export function createMemoryServiceRepository(initial: BookingService[]): ServiceRepository { const items = structuredClone(initial); return { async list() { return structuredClone(items.filter((item) => item.active)); }, async getBySlug(slug) { return structuredClone(items.find((item) => item.slug === slug && item.active) ?? null); } }; }
type ServiceDocument = Omit<BookingService, "id">;
export function createMongoServiceRepository(collection: Collection<ServiceDocument>): ServiceRepository { return { async list() { return (await collection.find({ active: true }).sort({ name: 1 }).toArray()).map(fromDocument); }, async getBySlug(slug) { const item = await collection.findOne({ slug, active: true }); return item ? fromDocument(item) : null; } }; }
function fromDocument(item: WithId<ServiceDocument>): BookingService { return { ...item, id: item._id.toHexString() }; }
