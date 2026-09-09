import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OverviewPage } from "../src/features/overview/overview-page";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <OverviewPage />
    </QueryClientProvider>,
  );
}

test("overview renders computed values, charts, accessible summary, and freshness", async () => {
  renderPage();
  expect(await screen.findByText("600")).toBeInTheDocument();
  expect(screen.getByText("74,700 units")).toBeInTheDocument();
  expect(screen.getByText(/Fresh through/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Show chart data" }));
  expect(screen.getByRole("table", { name: "Event volume by day" })).toBeInTheDocument();
  expect(screen.getAllByText("Partial period")).not.toHaveLength(0);
});
