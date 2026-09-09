import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("a seeded project completes the task, comment, and conflict lifecycle over the wire", async () => {
  const [projectsResponse, tasksResponse, peopleResponse, commentsResponse] = await Promise.all([api("/api/projects"), api("/api/tasks?page=1"), api("/api/people"), api("/api/comments?page=1")]);
  expect(projectsResponse.status).toBe(200); expect(tasksResponse.status).toBe(200); expect(peopleResponse.status).toBe(200); expect(commentsResponse.status).toBe(200);
  const projects = await projectsResponse.json(); const taskPage = await tasksResponse.json(); const people = await peopleResponse.json(); const comments = await commentsResponse.json();
  expect(projects.data).toHaveLength(3); expect(taskPage.pageInfo.total).toBe(28); expect(people.data).toHaveLength(4); expect(comments.pageInfo.total).toBe(15);

  const project = projects.data[0];
  const board = await api(`/api/tasks?projectId=${project.id}&sort=due-asc&page=1`);
  expect(board.status).toBe(200); expect((await board.json()).pageInfo.total).toBe(project.taskCount);

  const created = await api("/api/tasks", { method: "POST", body: JSON.stringify({ projectId: project.id, title: "Publish final launch runbook", description: "Record the final owners and handoff windows beside every launch-day step.", priority: "urgent", assigneeId: people.data[1].id, dueDate: "2026-09-05" }) });
  expect(created.status).toBe(201); const task = (await created.json()).data;
  expect(task).toMatchObject({ projectId: project.id, status: "todo", priority: "urgent", assigneeId: people.data[1].id });

  const moved = await api(`/api/tasks/${task.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "in-progress", updatedAt: task.updatedAt }) });
  expect(moved.status).toBe(200); expect((await moved.json()).data.status).toBe("in-progress");

  const comment = await api("/api/comments", { method: "POST", body: JSON.stringify({ taskId: task.id, authorId: people.data[2].id, body: "The runbook review is booked with support and release engineering for 15:30." }) });
  expect(comment.status).toBe(201); const createdComment = (await comment.json()).data;
  const timeline = await api(`/api/comments?taskId=${task.id}&page=1`);
  expect((await timeline.json()).data).toContainEqual(createdComment);

  const stale = await api(`/api/tasks/${task.id}/status`, { method: "PATCH", headers: { "x-request-id": "req-seam-task-stale" }, body: JSON.stringify({ status: "blocked", updatedAt: task.updatedAt }) });
  expect(stale.status).toBe(409);
  expect(await stale.json()).toEqual({ error: { code: "TASK_CONFLICT", message: "This task changed after you opened it. Load the current task and try again.", requestId: "req-seam-task-stale" } });
  const retained = await api(`/api/tasks/${task.id}`);
  expect((await retained.json()).data.status).toBe("in-progress");
});

function requiredApiUrl() { const value = process.env.SEAM_API_URL; if (!value) throw new Error("SEAM_API_URL must point to the API started by gate-seams"); return value; }
function api(path: string, init: RequestInit = {}) { return fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers } }); }
