import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createMemoryCommentRepository } from "../src/comments/repository.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { createMemoryProjectRepository } from "../src/projects/repository.js";
import { comments, people, projects, tasks, workFixture } from "../src/seed/work-fixture.js";
import { createMemoryTaskRepository, createMemoryWorkState } from "../src/tasks/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function app() { const state = createMemoryWorkState(workFixture); return createApp({ notes: createMemoryNoteRepository(notesFixture), projects: createMemoryProjectRepository(state), tasks: createMemoryTaskRepository(state), comments: createMemoryCommentRepository(state) }); }

describe("work tracker HTTP interface", () => {
  it("seeds projects, tasks, people, comments, and every planning state", async () => {
    const application = app();
    expect((await request(application).get("/api/projects")).body.data).toHaveLength(3);
    expect((await request(application).get("/api/tasks?page=1")).body.pageInfo).toEqual({ page: 1, pageSize: 12, total: 28, hasNext: true });
    expect((await request(application).get("/api/people")).body.data).toHaveLength(4);
    expect((await request(application).get("/api/comments?page=1")).body.pageInfo.total).toBe(15);
    expect(new Set(tasks.map((task) => task.status))).toEqual(new Set(["todo", "in-progress", "blocked", "done"]));
    expect(new Set(tasks.map((task) => task.priority))).toEqual(new Set(["low", "medium", "high", "urgent"]));
    expect(tasks.some((task) => task.dueDate < "2026-09-03")).toBe(true);
    expect(tasks.some((task) => task.dueDate === "2026-09-03")).toBe(true);
    expect(tasks.some((task) => task.dueDate > "2026-09-03")).toBe(true);
    expect({ projects: projects.length, people: people.length, comments: comments.length }).toEqual({ projects: 3, people: 4, comments: 15 });
  });

  it("filters a complete project board and creates an assigned task", async () => {
    const application = app(); const project = projects[0]!;
    const board = await request(application).get(`/api/tasks?projectId=${project.id}&page=1`);
    expect(board.status).toBe(200); expect(board.body.pageInfo.total).toBeGreaterThan(0);
    const created = await request(application).post("/api/tasks").send({ projectId: project.id, title: "Confirm launch-day support rota", description: "Name the primary and backup responder for each handoff window.", priority: "high", assigneeId: people[1]!.id, dueDate: "2026-09-05" });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ status: "todo", assigneeId: people[1]!.id, projectId: project.id });
  });

  it("keeps the first inline status change when a concurrent transition uses a stale token", async () => {
    const application = app(); const task = tasks.find((item) => item.status === "todo")!;
    const first = await request(application).patch(`/api/tasks/${task.id}/status`).send({ status: "in-progress", updatedAt: task.updatedAt });
    const stale = await request(application).patch(`/api/tasks/${task.id}/status`).set("x-request-id", "req-stale-task").send({ status: "blocked", updatedAt: task.updatedAt });
    expect(first.status).toBe(200); expect(first.body.data.status).toBe("in-progress");
    expect(stale.status).toBe(409);
    expect(stale.body).toEqual({ error: { code: "TASK_CONFLICT", message: "This task changed after you opened it. Load the current task and try again.", requestId: "req-stale-task" } });
    expect((await request(application).get(`/api/tasks/${task.id}`)).body.data.status).toBe("in-progress");
  });

  it("adds a concrete comment to the task timeline", async () => {
    const application = app(); const task = tasks[0]!;
    const created = await request(application).post("/api/comments").send({ taskId: task.id, authorId: people[2]!.id, body: "The revised copy is in the review folder with the two legal notes resolved." });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ taskId: task.id, authorId: people[2]!.id });
    const timeline = await request(application).get(`/api/comments?taskId=${task.id}&page=1`);
    expect(timeline.body.data.some((item: { id: string }) => item.id === created.body.data.id)).toBe(true);
  });
});
