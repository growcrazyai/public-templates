import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterBar } from "../src/features/explore/filter-bar";

test("filter form writes date range, category, account, and sort into the URL", async () => {
  render(<FilterBar />);
  await userEvent.selectOptions(screen.getByLabelText("Category"), "software");
  await userEvent.selectOptions(screen.getByLabelText("Account"), "reserve");
  await userEvent.selectOptions(screen.getByLabelText("Sort"), "amount_desc");
  await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
  const params = new URL(window.location.href).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({
    start: "2025-09-01",
    end: "2026-08-31",
    category: "software",
    account: "reserve",
    sort: "amount_desc",
  });
});
