import { render, userEvent } from "@testing-library/react-native";

import { EmptyState } from "@/components/empty-state";

it("groups its explanation and exposes an optional recovery action", async () => {
  const onAction = jest.fn();
  const view = await render(
    <EmptyState
      title="No matching items"
      message="Try another phrase or clear the filter."
      actionLabel="Clear filter"
      onAction={onAction}
    />,
  );

  expect(view.getByRole("summary")).toHaveTextContent("No matching items");
  expect(view.getByText("Try another phrase or clear the filter.")).toBeOnTheScreen();
  await userEvent.press(view.getByRole("button", { name: "Clear filter" }));
  expect(onAction).toHaveBeenCalledTimes(1);
});
