import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { QualityPage } from "../src/features/quality/quality-page";
import { RunDetailPage } from "../src/features/runs/run-detail-page";

function withQuery(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

test("run detail mounts stage, rejection, download, and retry controls", async () => {
  withQuery(<RunDetailPage runId="seed-run-4" />);
  expect(await screen.findByText("field-batch-4.csv")).toBeInTheDocument();
  expect(screen.getAllByText("Rows validated")).not.toHaveLength(0);
  expect(screen.getByText("invalid_datetime")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Download rejected rows" })).toHaveAttribute(
    "href",
    "/api/runs/seed-run-4/rejected.csv",
  );
  expect(screen.getByRole("button", { name: "Retry import" })).toBeInTheDocument();
});

test("quality view reconciles accepted, rejected, and duplicate counts", async () => {
  withQuery(<QualityPage />);
  expect(await screen.findByText("636")).toBeInTheDocument();
  expect(screen.getByText("5")).toBeInTheDocument();
  expect(screen.getByText("3")).toBeInTheDocument();
});
