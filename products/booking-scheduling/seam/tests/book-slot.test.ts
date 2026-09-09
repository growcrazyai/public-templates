import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("a public slot books once, disappears, conflicts, and remains reminder-queryable", async () => {
  const slots = await json("/api/availability/slots?service=planning-consultation&date=2026-09-14");
  const slot = slots.data.find((item: { startAt: string }) => item.startAt === "2026-09-14T09:00:00.000Z");
  expect(slot).toBeTruthy();
  const input = { serviceSlug: "planning-consultation", startAt: slot.startAt, customerName: "Rina Shah", customerEmail: "rina@example.test", notes: "Focus on the launch calendar." };
  const booked = await json("/api/bookings", { method: "POST", body: JSON.stringify(input) }, 201);
  expect(booked.data).toMatchObject({ status: "pending", customerName: "Rina Shah" });
  const nextSlots = await json("/api/availability/slots?service=planning-consultation&date=2026-09-14");
  expect(nextSlots.data.some((item: { startAt: string }) => item.startAt === slot.startAt)).toBe(false);
  const conflict = await fetch(new URL("/api/bookings", baseUrl), { method: "POST", headers: { "content-type": "application/json", "x-request-id": "seam-slot-conflict" }, body: JSON.stringify(input) });
  expect(conflict.status).toBe(409); expect(await conflict.json()).toEqual({ error: { code: "SLOT_UNAVAILABLE", message: "That time was just booked. Choose another available slot.", requestId: "seam-slot-conflict" } });
  const detail = await json(`/api/bookings/${booked.data.id}`); expect(detail.data.startAt).toBe(slot.startAt);
  const reminders = await json("/api/bookings/due-reminders?at=2026-09-15T09:00:00.000Z"); expect(reminders.data.every((item: { status: string }) => item.status === "confirmed")).toBe(true);
});

async function json(path: string, init?: RequestInit, status = 200): Promise<any> { const response = await fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers } }); expect(response.status).toBe(status); return response.json(); }
