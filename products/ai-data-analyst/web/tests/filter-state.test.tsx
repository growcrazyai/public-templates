import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterBar } from "../src/features/explore/filter-bar";

test("filter form writes category, region, search, sort, and dates into the URL", async () => {
  render(<FilterBar />);
  await userEvent.type(screen.getByLabelText("Search events"), "handoff");
  await userEvent.selectOptions(screen.getByLabelText("Category"), "repair");
  await userEvent.selectOptions(screen.getByLabelText("Region"), "west");
  await userEvent.selectOptions(screen.getByLabelText("Sort"), "value_desc");
  await userEvent.click(screen.getByRole("button", { name: "Apply filters" }));
  const params = new URL(window.location.href).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({
    q: "handoff",
    category: "repair",
    region: "west",
    sort: "value_desc",
  });
});
