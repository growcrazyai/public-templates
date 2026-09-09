import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { ProjectBoard } from "@/features/work/project-board";
import { TaskDetail } from "@/features/work/task-detail";
import type { Comment, Person, Project, Task } from "@/lib/api/client";

const project: Project = { id: "76b000000000000000000001", name: "Launch calendar", description: "Coordinate the public release, support coverage, and final publishing sequence.", color: "clay", taskCount: 10, doneCount: 2, createdAt: "2026-08-10T09:00:00.000Z" };
const person: Person = { id: "76a000000000000000000001", name: "Inez Moore", email: "inez@example.test", initials: "IM", color: "sage" };
const task: Task = { id: "76c000000000000000000001", projectId: project.id, title: "Confirm launch-day support rota", description: "Name the owner, confirm the handoff window, and leave the fallback path beside the primary plan.", status: "todo", priority: "high", assigneeId: person.id, dueDate: "2026-09-03", createdAt: "2026-08-10T09:00:00.000Z", updatedAt: "2026-09-01T09:00:00.000Z" };
const comment: Comment = { id: "76d000000000000000000001", taskId: task.id, authorId: person.id, body: "The first review is complete; two wording changes remain before approval.", createdAt: "2026-09-01T10:00:00.000Z" };
afterEach(() => vi.unstubAllGlobals());

describe("project work", () => {
  it("groups tasks by status and moves one through the same-origin API", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { ...task, status: "in-progress", updatedAt: "2026-09-03T15:00:00.000Z" } }), { status: 200, headers: { "content-type": "application/json" } })); vi.stubGlobal("fetch", fetch);
    render(<ToastProvider><ProjectBoard people={[person]} project={project} tasks={[task]} /></ToastProvider>);
    expect(screen.getByRole("heading", { name: "To do" })).toBeVisible(); expect(screen.getByRole("heading", { name: "Blocked" })).toBeVisible();
    await userEvent.selectOptions(screen.getByLabelText(`Move ${task.title}`), "in-progress");
    expect(await screen.findByText("Task moved")).toBeVisible();
    expect(fetch).toHaveBeenCalledWith(`/api/tasks/${task.id}/status`, expect.objectContaining({ method: "PATCH", body: expect.stringContaining(task.updatedAt) }));
  });

  it("keeps the task mounted after a concurrent status conflict", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: "TASK_CONFLICT", message: "This task changed after you opened it. Load the current task and try again.", requestId: "req-task" } }), { status: 409, headers: { "content-type": "application/json" } })));
    render(<ToastProvider><ProjectBoard people={[person]} project={project} tasks={[task]} /></ToastProvider>);
    await userEvent.selectOptions(screen.getByLabelText(`Move ${task.title}`), "blocked");
    expect(await screen.findByRole("alert")).toHaveTextContent("changed after you opened it");
    expect(screen.getByText(task.title)).toBeVisible();
  });

  it("adds a comment and confirms the timeline mutation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { ...comment, id: "76f000000000000000000001", body: "Support coverage is confirmed for every handoff window." } }), { status: 201, headers: { "content-type": "application/json" } })));
    render(<ToastProvider><TaskDetail comments={[comment]} people={[person]} project={project} task={task} /></ToastProvider>);
    await userEvent.type(screen.getByLabelText("Comment"), "Support coverage is confirmed for every handoff window.");
    await userEvent.click(screen.getByRole("button", { name: "Add comment" }));
    expect(await screen.findByText("Comment added")).toBeVisible();
    expect(screen.getByText(comment.body)).toBeVisible();
  });
});
