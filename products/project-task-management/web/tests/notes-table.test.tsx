import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotesTable } from "@/features/notes/notes-table";

const notes = [
  {
    id: "65a000000000000000000001",
    title: "Release checklist",
    body: "Confirm the migration and publish the release notes.",
    pinned: true,
    createdAt: "2026-08-31T09:00:00.000Z",
    updatedAt: "2026-09-03T08:45:00.000Z",
  },
];

describe("NotesTable", () => {
  it("renders a populated collection with detail and pagination links", () => {
    render(
      <NotesTable
        notes={notes}
        pageInfo={{ page: 1, pageSize: 10, total: 18, hasNext: true }}
        query={{ q: "", sort: "updated-desc", page: 1 }}
      />,
    );

    expect(screen.getByRole("link", { name: "Release checklist" })).toHaveAttribute(
      "href",
      "/examples/notes/65a000000000000000000001",
    );
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/examples/notes?q=&sort=updated-desc&page=2",
    );
    expect(screen.getByText("18 notes")).toBeVisible();
  });
});
