import { AppError } from "../errors/app-error.js";
import type { ServiceRepository } from "./repository.js";
export function createServiceService(repository: ServiceRepository) { return { list: () => repository.list(), async get(slug: string) { const item = await repository.getBySlug(slug); if (!item) throw new AppError(404, "SERVICE_NOT_FOUND", "Booking service not found."); return item; } }; }
export type ServiceService = ReturnType<typeof createServiceService>;
