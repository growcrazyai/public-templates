import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BudgetsPage } from "../src/features/budgets/budgets-page";
import { ForecastPage } from "../src/features/forecasts/forecast-page";
import { ReportsPage } from "../src/features/reports/reports-page";

function renderPage(page: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
}

test("budget grid exposes actual, variance, and an inline versioned edit", async () => {
  renderPage(<BudgetsPage />);
  expect(await screen.findByRole("heading", { name: "August plan" })).toBeInTheDocument();
  expect(screen.getAllByRole("row")).toHaveLength(10);
  expect(screen.getByLabelText("Salary budget")).toHaveValue(25_000);
  const software = screen.getByLabelText("Software budget");
  await userEvent.clear(software);
  await userEvent.type(software, "760");
  await userEvent.click(screen.getByRole("button", { name: "Save software budget" }));
  expect(await screen.findByText("Software budget saved at version 2.")).toBeInTheDocument();
});

test("forecast names its method and keeps chart data accessible", async () => {
  renderPage(<ForecastPage />);
  expect(await screen.findByRole("heading", { name: "Cash outlook" })).toBeInTheDocument();
  expect(screen.getByText("Trailing 3-month average")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Actual and projected monthly net cash" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Show forecast data" }));
  expect(screen.getByRole("table", { name: "Forecast values" })).toBeInTheDocument();
});

test("monthly report renders reconciled totals and a CSV export", async () => {
  renderPage(<ReportsPage />);
  expect(await screen.findByRole("heading", { name: "Monthly statement" })).toBeInTheDocument();
  expect(screen.getByText("$31,480")).toBeInTheDocument();
  expect(screen.getByText("$17,240")).toBeInTheDocument();
  expect(screen.getByText("$14,240")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Export August CSV" })).toHaveAttribute(
    "href",
    "/api/reports/monthly.csv?month=2026-08",
  );
});
