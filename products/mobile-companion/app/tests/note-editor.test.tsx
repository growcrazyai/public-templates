import { act, render, userEvent, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import { ApiError } from "@/lib/api/client";
import { NoteEditor } from "@/features/notes/note-editor";

it("keeps an invalid draft and shows local field guidance", async () => {
  const onSave = jest.fn();
  const view = await render(<NoteEditor onSave={onSave} />);

  await userEvent.type(view.getByLabelText("Title"), "   ");
  await userEvent.type(view.getByLabelText("Body"), "A useful thought");
  await userEvent.press(view.getByRole("button", { name: "Save item" }));

  expect(await view.findByText("Enter a title")).toBeTruthy();
  expect(view.getByDisplayValue("A useful thought")).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
});

it("maps API field codes and preserves the failed draft", async () => {
  const onSave = jest.fn(async () => {
    throw new ApiError(400, "VALIDATION_ERROR", "Check the highlighted fields.", {
      title: ["too_big"],
    });
  });
  const view = await render(<NoteEditor onSave={onSave} />);

  await userEvent.type(view.getByLabelText("Title"), "Draft title");
  await userEvent.press(view.getByRole("button", { name: "Save item" }));

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(await view.findByText("Keep the title under 120 characters.")).toBeTruthy();
  expect(view.getByDisplayValue("Draft title")).toBeTruthy();
});

it("recovers from a failed delete without an unhandled rejection", async () => {
  const onDelete = jest.fn(async () => {
    throw new ApiError(500, "INTERNAL_ERROR", "Delete is temporarily unavailable.");
  });
  let confirmDelete: (() => Promise<void>) | undefined;
  const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    confirmDelete = buttons?.find((button) => button.style === "destructive")?.onPress as
      (() => Promise<void>) | undefined;
  });
  const view = await render(
    <NoteEditor
      initialValue={{
        id: "65a000000000000000000001",
        title: "Release checklist",
        body: "Review the rollout.",
        pinned: true,
        status: "in-progress",
        priority: "high",
        createdAt: "2026-09-01T10:00:00.000Z",
        updatedAt: "2026-09-03T10:00:00.000Z",
      }}
      onSave={async () => undefined}
      onDelete={onDelete}
    />,
  );

  await userEvent.press(view.getByRole("button", { name: "Delete item" }));
  await act(async () => confirmDelete?.());

  expect(await view.findByRole("alert")).toHaveTextContent("Delete is temporarily unavailable.");
  expect(view.getByRole("button", { name: "Try delete again" })).toBeOnTheScreen();
  alert.mockRestore();
});
