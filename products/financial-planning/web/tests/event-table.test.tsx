import { render, waitFor } from "@testing-library/react";
import { EventTable } from "../src/features/explore/event-table";
import type { Transaction } from "../src/lib/api/client";

test("6,000 records keep the mounted row DOM bounded", async () => {
  const events: Transaction[] = Array.from({ length: 6000 }, (_, index) => ({
    id: `transaction-${index}`,
    externalId: `external-${index}`,
    date: "2026-08-01",
    category: "software",
    account: "operating",
    amount: -index,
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
