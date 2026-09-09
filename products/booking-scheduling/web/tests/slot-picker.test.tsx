import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SlotPicker } from "@/features/booking/slot-picker";
import type { BookingService } from "@/lib/api/client";

const service: BookingService = { id: "69a000000000000000000001", slug: "planning-consultation", name: "Planning consultation", description: "A focused planning session.", durationMinutes: 45, bufferMinutes: 15, timezone: "UTC", active: true };
const slot = { startAt: "2026-09-07T09:00:00.000Z", endAt: "2026-09-07T09:45:00.000Z" };

afterEach(() => vi.unstubAllGlobals());

describe("SlotPicker", () => {
  it("walks through time, details, pending creation, and confirmation", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(json({ data: [slot] }))
      .mockResolvedValueOnce(json({ data: { id: "69d000000000000000000099", serviceId: service.id, serviceSlug: service.slug, serviceName: service.name, customerName: "Rina Shah", customerEmail: "rina@example.test", status: "pending", ...slot, reminderDueAt: "2026-09-06T09:00:00.000Z", createdAt: "2026-09-03T16:00:00.000Z", updatedAt: "2026-09-03T16:00:00.000Z" } }, 201));
    vi.stubGlobal("fetch", fetch);
    render(<SlotPicker service={service} />);

    await userEvent.click(await screen.findByRole("button", { name: "9:00 AM" }));
    await userEvent.click(screen.getByRole("button", { name: "Continue to details" }));
    await userEvent.type(screen.getByLabelText("Name"), "Rina Shah");
    await userEvent.type(screen.getByLabelText("Email"), "rina@example.test");
    await userEvent.click(screen.getByRole("button", { name: "Request booking" }));

    expect(await screen.findByRole("heading", { name: "You’re on the calendar" })).toBeVisible();
    expect(fetch).toHaveBeenLastCalledWith("/api/bookings", expect.objectContaining({ method: "POST" }));
  });

  it("refreshes availability and explains a double-booking conflict", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(json({ data: [slot] }))
      .mockResolvedValueOnce(json({ error: { code: "SLOT_UNAVAILABLE", message: "That time was just booked. Choose another available slot.", requestId: "req-conflict" } }, 409))
      .mockResolvedValueOnce(json({ data: [] }));
    vi.stubGlobal("fetch", fetch);
    render(<SlotPicker service={service} />);
    await userEvent.click(await screen.findByRole("button", { name: "9:00 AM" }));
    await userEvent.click(screen.getByRole("button", { name: "Continue to details" }));
    await userEvent.type(screen.getByLabelText("Name"), "Rina Shah");
    await userEvent.type(screen.getByLabelText("Email"), "rina@example.test");
    await userEvent.click(screen.getByRole("button", { name: "Request booking" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("just booked");
    await waitFor(() => expect(screen.getByText("No times are open this day. Choose another day.")).toBeVisible());
  });
});

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }); }
