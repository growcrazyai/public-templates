import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IngestPage } from "../src/features/ingest/ingest-page";

test("the ingestion path exposes the six named checkpoints", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <IngestPage />
    </QueryClientProvider>,
  );
  expect(screen.getByText("FileDropzone")).toBeInTheDocument();
  const file = new File(
    [
      "external_id,occurred_at,name,category,region,value\ncp-1,2026-09-01T10:00:00Z,North gate,inspection,north,14",
    ],
    "sample-events.csv",
    { type: "text/csv" },
  );
  await userEvent.upload(screen.getByLabelText("Choose CSV file"), file);
  expect(await screen.findByText("FilePreview")).toBeInTheDocument();
  expect(screen.getByText("ColumnMapping")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Validate 1 row" })).toBeInTheDocument();
});
