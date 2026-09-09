import { render, waitFor } from "@testing-library/react";
import { EventTable } from "../src/features/explore/event-table";
import type { EventRecord } from "../src/lib/api/client";

test("6,000 records keep the mounted row DOM bounded", async () => {
  const events: EventRecord[] = Array.from({ length: 6000 }, (_, index) => ({
    id: `event-${index}`,
    externalId: `external-${index}`,
    occurredAt: "2026-09-01T10:00:00Z",
    name: `Measured checkpoint ${index}`,
    category: "review",
    region: "north",
    value: index,
  }));
  const { container } = render(
    <EventTable events={events} hasMore={false} onLoadMore={() => {}} />,
  );
  await waitFor(() => {
    const mounted = container.querySelectorAll("[data-event-row]");
    expect(mounted.length).toBeGreaterThan(0);
    expect(mounted.length).toBeLessThan(50);
  });
});
