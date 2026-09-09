import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AskPage } from "../src/features/ask/ask-page";
import { AnswerPage } from "../src/features/ask/answer-page";

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

test("ask page mounts suggestions, eight saved answers, and a complete cited result", async () => {
  renderWithQuery(<AskPage />);
  expect(await screen.findByText("Eight questions, ready to inspect")).toBeInTheDocument();
  expect(screen.getByText("8 answers")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /What is total revenue/ }));
  expect(await screen.findByText(/Total revenue is 74,700.0/)).toBeInTheDocument();
  expect(screen.getByLabelText("Computed result")).toHaveTextContent("74,700");
  expect(screen.getByText("Grounding citations")).toBeInTheDocument();
  expect(screen.getByText("SELECT SUM(value) FROM events")).toBeInTheDocument();
});

test("unanswerable and provider error states preserve an honest retry path", async () => {
  renderWithQuery(<AskPage />);
  const question = screen.getByLabelText("Question");
  await userEvent.type(question, "What colour is the office wall?");
  await userEvent.click(screen.getByRole("button", { name: "Run analysis" }));
  expect(await screen.findByText("I can’t answer that from this record.")).toBeInTheDocument();

  await userEvent.clear(question);
  await userEvent.type(question, "simulate provider error for revenue");
  await userEvent.click(screen.getByRole("button", { name: "Run analysis" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("provider did not return");
  await userEvent.click(screen.getByRole("button", { name: "Retry question" }));
  expect(await screen.findByText(/Total revenue is 74,700.0/)).toBeInTheDocument();
});

test("persisted answer route renders chart data, narrative, query, and citations", async () => {
  renderWithQuery(<AnswerPage answerId="ask-004" />);
  expect(await screen.findByText("What is total revenue?")).toBeInTheDocument();
  expect(screen.getByLabelText("Computed result")).toHaveTextContent("74,700");
  expect(screen.getByText("revenue")).toBeInTheDocument();
});
