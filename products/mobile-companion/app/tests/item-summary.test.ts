import { summarizeItems } from "@/features/notes/use-notes";
import type { Item } from "@/lib/api/client";

const shared = {
  body: "A glanceable activity record.",
  pinned: false,
  priority: "medium" as const,
  createdAt: "2026-09-03T08:00:00.000Z",
};

const items = [
  {
    ...shared,
    id: "65a000000000000000000001",
    title: "First",
    status: "todo",
    updatedAt: "2026-09-03T10:00:00.000Z",
  },
  {
    ...shared,
    id: "65a000000000000000000002",
    title: "Second",
    status: "in-progress",
    updatedAt: "2026-09-03T09:00:00.000Z",
  },
  {
    ...shared,
    id: "65a000000000000000000003",
    title: "Third",
    status: "done",
    updatedAt: "2026-09-03T08:00:00.000Z",
  },
  {
    ...shared,
    id: "65a000000000000000000004",
    title: "Fourth",
    status: "done",
    updatedAt: "2026-09-03T07:00:00.000Z",
  },
] satisfies Item[];

test("summarizes every item while keeping the three newest activities", () => {
  expect(summarizeItems(items)).toMatchObject({
    recent: items.slice(0, 3),
    counts: { todo: 1, inProgress: 1, done: 2 },
  });
});
