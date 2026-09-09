import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { createMemoryAvailabilityRepository } from "../src/availability/repository.js";
import { createMemoryBookingRepository } from "../src/bookings/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { schedulingFixture } from "../src/seed/scheduling-fixture.js";
import { notesFixture } from "../src/seed/notes-fixture.js";
import { createMemoryServiceRepository } from "../src/services/repository.js";

function testApp() { return createApp({ notes: createMemoryNoteRepository(notesFixture), services: createMemoryServiceRepository(schedulingFixture.services), availability: createMemoryAvailabilityRepository(schedulingFixture.rules, schedulingFixture.exceptions), bookings: createMemoryBookingRepository(schedulingFixture.bookings) }); }

describe("booking scheduling", () => {
  it("seeds three services and fourteen bookings across all lifecycle states", async () => {
    const app = testApp(); const services = await request(app).get("/api/services"); const bookings = await request(app).get("/api/bookings?page=1&sort=start-asc");
    expect(services.body.data).toHaveLength(3); expect(bookings.body.pageInfo.total).toBe(14);
    expect(new Set(schedulingFixture.bookings.map((item) => item.status))).toEqual(new Set(["pending", "confirmed", "cancelled", "completed"]));
  });

  it("computes public slots from weekly rules, exceptions, and occupied bookings", async () => {
    const response = await request(testApp()).get("/api/availability/slots?service=planning-consultation&date=2026-09-14");
    expect(response.status).toBe(200); expect(response.body.data.length).toBeGreaterThan(2);
    expect(response.body.data.every((slot: { startAt: string }) => slot.startAt.startsWith("2026-09-14"))).toBe(true);
  });

  it("books a free slot once and returns the canonical 409 on a second attempt", async () => {
    const app = testApp(); const input = schedulingFixture.conflictingAttempt;
    const first = await request(app).post("/api/bookings").send(input);
    const second = await request(app).post("/api/bookings").set("x-request-id", "req-double-booking").send(input);
    expect(first.status).toBe(201); expect(first.body.data.status).toBe("pending");
    expect(second.status).toBe(409); expect(second.body).toEqual({ error: { code: "SLOT_UNAVAILABLE", message: "That time was just booked. Choose another available slot.", requestId: "req-double-booking" } });
  });

  it("returns only confirmed reminders due at the requested instant", async () => {
    const response = await request(testApp()).get("/api/bookings/due-reminders?at=2026-09-15T09:00:00.000Z");
    expect(response.status).toBe(200); expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data.every((item: { status: string; reminderDueAt: string }) => item.status === "confirmed" && item.reminderDueAt <= "2026-09-15T09:00:00.000Z")).toBe(true);
  });
});
