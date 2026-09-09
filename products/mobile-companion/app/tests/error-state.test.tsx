import { render, userEvent } from "@testing-library/react-native";

import { ErrorState } from "@/components/error-state";

it("announces a recoverable error and invokes retry", async () => {
  const onRetry = jest.fn();
  const view = await render(
    <ErrorState
      title="Items are out of reach"
      message="Your saved items are safe."
      onRetry={onRetry}
    />,
  );

  expect(view.getByRole("alert")).toHaveTextContent("Items are out of reach");
  expect(view.getByText("Your saved items are safe.")).toBeOnTheScreen();
  await userEvent.press(view.getByRole("button", { name: "Try again" }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
