import type { AvailabilityException, AvailabilityRule } from "../availability/schema.js";
import type { Booking, CreateBookingInput } from "../bookings/schema.js";
import type { BookingService } from "../services/schema.js";

const services: BookingService[] = [
  { id: "69a000000000000000000001", slug: "planning-consultation", name: "Planning consultation", description: "A focused session to turn priorities into a working calendar.", durationMinutes: 45, bufferMinutes: 15, timezone: "UTC", active: true },
  { id: "69a000000000000000000002", slug: "portfolio-review", name: "Portfolio review", description: "A structured review with written next steps.", durationMinutes: 30, bufferMinutes: 15, timezone: "UTC", active: true },
  { id: "69a000000000000000000003", slug: "team-onboarding", name: "Team onboarding", description: "A practical onboarding session for a new operating team.", durationMinutes: 60, bufferMinutes: 30, timezone: "UTC", active: true },
];

const rules: AvailabilityRule[] = [1, 2, 3, 4, 5].map((dayOfWeek, index) => ({ id: objectId(0x69b000000000000000000000n + BigInt(index + 1)), dayOfWeek, startTime: "09:00", endTime: dayOfWeek === 5 ? "15:00" : "17:00", enabled: true }));
const exceptions: AvailabilityException[] = [
  { id: "69c000000000000000000001", date: "2026-09-09", closed: false, startTime: "12:00", endTime: "16:00" },
  { id: "69c000000000000000000002", date: "2026-09-11", closed: true },
  { id: "69c000000000000000000003", date: "2026-09-17", closed: false, startTime: "10:00", endTime: "14:00" },
];

const bookingSpecs = [
  [0, "Ravi Menon", "ravi@example.test", "pending", "2026-09-07T10:00:00.000Z"], [1, "Tara Bell", "tara@example.test", "confirmed", "2026-09-07T11:15:00.000Z"],
  [2, "Mina Cho", "mina@example.test", "completed", "2026-09-08T09:00:00.000Z"], [0, "Owen Diaz", "owen@example.test", "confirmed", "2026-09-08T13:00:00.000Z"],
  [1, "Pia Shah", "pia@example.test", "cancelled", "2026-09-09T12:00:00.000Z"], [2, "Ken Ito", "ken@example.test", "pending", "2026-09-09T13:30:00.000Z"],
  [0, "Lena Roy", "lena@example.test", "completed", "2026-09-10T09:00:00.000Z"], [1, "Noah King", "noah@example.test", "confirmed", "2026-09-10T10:30:00.000Z"],
  [2, "Sara Bose", "sara@example.test", "cancelled", "2026-09-14T12:00:00.000Z"], [0, "Rina Shah", "rina@example.test", "cancelled", "2026-09-14T09:00:00.000Z"],
  [1, "Vik Sen", "vik@example.test", "confirmed", "2026-09-15T09:00:00.000Z"], [2, "Wes Park", "wes@example.test", "pending", "2026-09-16T09:00:00.000Z"],
  [0, "Yara Ali", "yara@example.test", "confirmed", "2026-09-17T10:00:00.000Z"], [1, "Zane Cole", "zane@example.test", "completed", "2026-09-18T09:00:00.000Z"],
] as const;

const bookings: Booking[] = bookingSpecs.map(([serviceIndex, customerName, customerEmail, status, startAt], index) => {
  const service = services[serviceIndex]!; const start = Date.parse(startAt); const endAt = new Date(start + service.durationMinutes * 60_000).toISOString();
  return { id: objectId(0x69d000000000000000000000n + BigInt(index + 1)), serviceId: service.id, serviceSlug: service.slug, serviceName: service.name, customerName, customerEmail, notes: index % 3 === 0 ? "Bring the current planning notes." : undefined, status, startAt, endAt, reminderDueAt: new Date(start - 86_400_000).toISOString(), ...(index === 2 ? { reminderSentAt: new Date(start - 82_800_000).toISOString() } : {}), createdAt: "2026-09-01T08:00:00.000Z", updatedAt: `2026-09-${String(1 + (index % 3)).padStart(2, "0")}T08:00:00.000Z` };
});

const conflictingAttempt: CreateBookingInput = { serviceSlug: "planning-consultation", startAt: "2026-09-14T09:00:00.000Z", customerName: "Rina Shah", customerEmail: "rina@example.test", notes: "Focus on the launch calendar." };
export const schedulingFixture = { services, rules, exceptions, bookings, conflictingAttempt, days: Array.from({ length: 14 }, (_, index) => `2026-09-${String(7 + index).padStart(2, "0")}`) };
function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
