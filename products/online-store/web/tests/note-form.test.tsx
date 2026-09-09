import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NoteForm } from "@/features/notes/note-form";

describe("NoteForm", () => {
  it("keeps validation beside the field and does not submit invalid input", async () => {
    const save = vi.fn();
    render(<NoteForm mode="create" save={save} />);

    await userEvent.click(screen.getByRole("button", { name: "Create note" }));

    expect(await screen.findByText("Enter a title")).toBeVisible();
    expect(save).not.toHaveBeenCalled();
  });

  it("disables the submit action while a save is pending", async () => {
    const save = vi.fn(() => new Promise<never>(() => undefined));
    render(<NoteForm mode="create" save={save} />);
    await userEvent.type(screen.getByLabelText("Title"), "Printer setup");

    await userEvent.click(screen.getByRole("button", { name: "Create note" }));

    expect(screen.getByRole("button", { name: "Saving note" })).toBeDisabled();
  });
});
