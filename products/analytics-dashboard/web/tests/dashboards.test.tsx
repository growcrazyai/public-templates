import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DashboardPage } from "../src/features/dashboards/dashboard-page";
import { DashboardsPage } from "../src/features/dashboards/dashboards-page";
import { MetricPage } from "../src/features/metrics/metric-page";

function renderPage(page: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}

test("saved dashboard renders comparison KPIs, four charts, and one reconciled breakdown", async () => {
  renderPage(<DashboardPage dashboardId="dashboard-executive" />);

  expect(await screen.findByRole("heading", { name: "Executive pulse" })).toBeInTheDocument();
  expect(screen.getByLabelText("Comparison period")).toHaveValue("previous_period");
  expect(screen.getAllByText(/vs previous period/, { selector: ".delta" })).toHaveLength(4);
  expect(screen.getAllByRole("img", { name: /daily/i })).toHaveLength(4);
  expect(screen.getByRole("table", { name: "Metric channel breakdown" })).toBeInTheDocument();
  expect(screen.getByText("Saved filter · every channel · every region")).toBeInTheDocument();
});

test("dashboard index and metric drill-down expose seeded decision views", async () => {
  const view = renderPage(<DashboardsPage />);
  expect(await screen.findByText("Organic acquisition")).toBeInTheDocument();
  expect(screen.getByText("North revenue review")).toBeInTheDocument();
  view.unmount();

  renderPage(<MetricPage metric="revenue" />);
  expect(await screen.findByRole("heading", { name: "Revenue" })).toBeInTheDocument();
  expect(screen.getByText("$89,250")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Show daily values" }));
  expect(screen.getByRole("table", { name: "Revenue by day" })).toBeInTheDocument();
});
