import type { BookingRepository } from "../bookings/repository.js";
import type { Booking } from "../bookings/schema.js";
import { AppError } from "../errors/app-error.js";
import type { ServiceRepository } from "../services/repository.js";
import type { BookingService } from "../services/schema.js";
import type { AvailabilityException, AvailabilityRule, ReplaceAvailabilityInput, Slot } from "./schema.js";
import type { AvailabilityRepository } from "./repository.js";

export function computeSlots(date: string, service: BookingService, rules: AvailabilityRule[], exceptions: AvailabilityException[], bookings: Booking[]): Slot[] {
  const exception = exceptions.find((item) => item.date === date); if (exception?.closed) return [];
  const dayOfWeek = new Date(`${date}T12:00:00.000Z`).getUTCDay(); const rule = rules.find((item) => item.dayOfWeek === dayOfWeek && item.enabled);
  const startTime = exception?.startTime ?? rule?.startTime; const endTime = exception?.endTime ?? rule?.endTime; if (!startTime || !endTime) return [];
  const opening = Date.parse(`${date}T${startTime}:00.000Z`); const closing = Date.parse(`${date}T${endTime}:00.000Z`); const duration = service.durationMinutes * 60_000; const step = (service.durationMinutes + service.bufferMinutes) * 60_000; const slots: Slot[] = [];
  for (let start = opening; start + duration <= closing; start += step) { const end = start + duration; const occupied = bookings.some((item) => item.status !== "cancelled" && Date.parse(item.startAt) < end && Date.parse(item.endAt) > start); if (!occupied) slots.push({ startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString() }); }
  return slots;
}

export function createAvailabilityService(repository: AvailabilityRepository, services: ServiceRepository, bookings: BookingRepository) { return {
  get: () => repository.get(), replace: (input: ReplaceAvailabilityInput) => repository.replace(input),
  async slots(serviceSlug: string, date: string) { const service = await services.getBySlug(serviceSlug); if (!service) throw new AppError(404, "SERVICE_NOT_FOUND", "Booking service not found."); const [{ rules, exceptions }, occupied] = await Promise.all([repository.get(), bookings.listForDay(service.id, date)]); return computeSlots(date, service, rules, exceptions, occupied); },
}; }
export type AvailabilityService = ReturnType<typeof createAvailabilityService>;
