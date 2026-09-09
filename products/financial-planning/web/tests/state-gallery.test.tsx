import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StateGallery } from "../src/dev/state-gallery";
import { SettingsPage } from "../src/features/settings/settings-page";

test("state gallery mounts the full query and ingestion state matrix", () => {
  render(<StateGallery />);
  for (const label of [
    "Initial loading",
    "Populated",
    "Empty source",
    "Filtered empty",
    "Recoverable error",
    "Stale and refreshing",
    "Idle",
    "Drag active",
    "Validating",
    "Queued",
    "Processing",
    "Succeeded",
    "Partially succeeded",
    "Failed",
    "Retrying",
    "Budget saving",
    "Favorable variance",
    "Concurrent edit",
    "Actual month",
    "Projected month",
    "Signed refund",
  ])
    expect(screen.getByText(label)).toBeInTheDocument();
});

test("appearance selection applies the complete semantic dark theme", async () => {
  render(<SettingsPage />);
  await userEvent.selectOptions(screen.getByLabelText("Interface theme"), "dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("data-app-theme")).toBe("dark");
});
