import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { NotesController } from "@/features/notes/use-notes";

const server = setupServer(
  http.get("*/api/notes", ({ request }) => {
    const url = new URL(request.url);
    expect(url.searchParams.get("q")).toBe("absent");
    return HttpResponse.json({ data: [], pageInfo: { page: 1, pageSize: 10, total: 0, hasNext: false } });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("NotesController", () => {
  it("refreshes through the same-origin API and reaches filtered-empty without real network", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NotesController
          initialData={{
            data: [{ id: "65a000000000000000000001", title: "Old result", body: "Will refresh.", pinned: false, createdAt: "2026-09-01T09:00:00.000Z", updatedAt: "2026-09-01T09:00:00.000Z" }],
            pageInfo: { page: 1, pageSize: 10, total: 1, hasNext: false },
          }}
          query={{ q: "absent", sort: "updated-desc", page: 1 }}
        />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("No matching notes")).toBeVisible();
  });
});
