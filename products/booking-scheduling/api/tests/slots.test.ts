import { describe, expect, it } from "vitest";

import { computeSlots } from "../src/availability/service.js";
import type { AvailabilityException, AvailabilityRule } from "../src/availability/schema.js";
import type { Booking } from "../src/bookings/schema.js";
import type { BookingService } from "../src/services/schema.js";

const service: BookingService = { id: "69a000000000000000000001", slug: "consultation", name: "Planning consultation", description: "A focused planning session.", durationMinutes: 30, bufferMinutes: 15, timezone: "UTC", active: true };
const monday: AvailabilityRule = { id: "69b000000000000000000001", dayOfWeek: 1, startTime: "09:00", endTime: "11:00", enabled: true };

describe("computeSlots", () => {
  it("applies service duration and buffer without crossing closing time", () => {
    expect(computeSlots("2026-09-07", service, [monday], [], [])).toEqual([
      { startAt: "2026-09-07T09:00:00.000Z", endAt: "2026-09-07T09:30:00.000Z" },
      { startAt: "2026-09-07T09:45:00.000Z", endAt: "2026-09-07T10:15:00.000Z" },
      { startAt: "2026-09-07T10:30:00.000Z", endAt: "2026-09-07T11:00:00.000Z" },
    ]);
  });

  it("closes an entire day for an exception", () => {
    const exceptions: AvailabilityException[] = [{ id: "69c000000000000000000001", date: "2026-09-07", closed: true }];
    expect(computeSlots("2026-09-07", service, [monday], exceptions, [])).toEqual([]);
  });

  it("uses exception hours instead of weekly hours", () => {
    const exceptions: AvailabilityException[] = [{ id: "69c000000000000000000002", date: "2026-09-07", closed: false, startTime: "13:00", endTime: "14:00" }];
    expect(computeSlots("2026-09-07", service, [monday], exceptions, [])).toEqual([{ startAt: "2026-09-07T13:00:00.000Z", endAt: "2026-09-07T13:30:00.000Z" }]);
  });

  it("blocks pending and confirmed overlaps but ignores cancelled bookings", () => {
    const pending = booking("pending", "2026-09-07T09:00:00.000Z", "2026-09-07T09:30:00.000Z");
    const confirmed = booking("confirmed", "2026-09-07T09:45:00.000Z", "2026-09-07T10:15:00.000Z");
    const cancelled = booking("cancelled", "2026-09-07T10:30:00.000Z", "2026-09-07T11:00:00.000Z");
    expect(computeSlots("2026-09-07", service, [monday], [], [pending, confirmed, cancelled])).toEqual([{ startAt: "2026-09-07T10:30:00.000Z", endAt: "2026-09-07T11:00:00.000Z" }]);
  });

  it("returns no slots when the weekly rule is disabled or absent", () => {
    expect(computeSlots("2026-09-07", service, [{ ...monday, enabled: false }], [], [])).toEqual([]);
    expect(computeSlots("2026-09-08", service, [monday], [], [])).toEqual([]);
  });
});

function booking(status: Booking["status"], startAt: string, endAt: string): Booking {
  return { id: "69d000000000000000000001", serviceId: service.id, serviceSlug: service.slug, serviceName: service.name, customerName: "Test guest", customerEmail: "guest@example.test", status, startAt, endAt, reminderDueAt: startAt, createdAt: "2026-09-01T08:00:00.000Z", updatedAt: "2026-09-01T08:00:00.000Z" };
}
