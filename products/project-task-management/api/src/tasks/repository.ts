import { ObjectId, type Db } from "mongodb";
import { AppError } from "../errors/app-error.js";
import type { Comment } from "../comments/schema.js";
import type { Person, Project } from "../projects/schema.js";
import type { CreateTaskInput, ListTasksQuery, Task, UpdateTaskStatusInput } from "./schema.js";

export type WorkData = { revision: number; projects: Project[]; tasks: Task[]; people: Person[]; comments: Comment[] };
export type MemoryWorkState = { data: WorkData };
export type TasksPage = { data: Task[]; pageInfo: { page: number; pageSize: number; total: number; hasNext: boolean } };
export interface TaskRepository { list(query: ListTasksQuery): Promise<TasksPage>; get(id: string): Promise<Task | null>; create(input: CreateTaskInput): Promise<Task>; updateStatus(id: string, input: UpdateTaskStatusInput): Promise<Task | null>; }
export function createMemoryWorkState(initial: WorkData): MemoryWorkState { return { data: structuredClone(initial) }; }
export function createMemoryTaskRepository(state: MemoryWorkState): TaskRepository { let sequence = 0; return makeRepository(() => structuredClone(state.data), async (change) => { const next = structuredClone(state.data); const result = change(next); next.revision += 1; state.data = next; return structuredClone(result); }, () => objectId(0x76e000000000000000000000n + BigInt(++sequence))); }
export function createMongoTaskRepository(database: Db): TaskRepository { return makeRepository(() => readWork(database), (change) => mutateWork(database, change), () => new ObjectId().toHexString()); }

function makeRepository(read: () => WorkData | Promise<WorkData>, mutate: <T>(change: (state: WorkData) => T) => Promise<T>, nextId: () => string): TaskRepository {
  return {
    async list(query) { const state = await read(); const priority = { low: 0, medium: 1, high: 2, urgent: 3 }; const items = state.tasks.filter((task) => (!query.projectId || task.projectId === query.projectId) && (!query.assigneeId || task.assigneeId === query.assigneeId) && (!query.status || task.status === query.status)); items.sort(query.sort === "updated-desc" ? (a, b) => b.updatedAt.localeCompare(a.updatedAt) : query.sort === "priority-desc" ? (a, b) => priority[b.priority] - priority[a.priority] : (a, b) => a.dueDate.localeCompare(b.dueDate)); const pageSize = 12; const start = (query.page - 1) * pageSize; return { data: structuredClone(items.slice(start, start + pageSize)), pageInfo: { page: query.page, pageSize, total: items.length, hasNext: start + pageSize < items.length } }; },
    async get(id) { const state = await read(); return structuredClone(state.tasks.find((task) => task.id === id) ?? null); },
    create(input) { return mutate((state) => { const project = state.projects.find((item) => item.id === input.projectId); if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found."); if (!state.people.some((item) => item.id === input.assigneeId)) throw new AppError(404, "PERSON_NOT_FOUND", "Assignee not found."); const now = "2026-09-03T14:00:00.000Z"; const task: Task = { id: nextId(), ...input, status: "todo", createdAt: now, updatedAt: now }; state.tasks.push(task); project.taskCount += 1; return task; }); },
    updateStatus(id, input) { return mutate((state) => { const task = state.tasks.find((item) => item.id === id); if (!task) return null; if (task.updatedAt !== input.updatedAt) throw new AppError(409, "TASK_CONFLICT", "This task changed after you opened it. Load the current task and try again."); const project = state.projects.find((item) => item.id === task.projectId)!; if (task.status !== "done" && input.status === "done") project.doneCount += 1; if (task.status === "done" && input.status !== "done") project.doneCount -= 1; task.status = input.status; task.updatedAt = new Date(Date.parse(task.updatedAt) + 1).toISOString(); return task; }); },
  };
}

type WorkDocument = WorkData & { _id: "work" };
export async function readWork(database: Db): Promise<WorkData> { const document = await database.collection<WorkDocument>("work_state").findOne({ _id: "work" }); if (!document) throw new Error("work state is not seeded"); const { _id: _ignored, ...data } = document; return data; }
export async function mutateWork<T>(database: Db, change: (state: WorkData) => T): Promise<T> { for (let attempt = 0; attempt < 5; attempt += 1) { const current = await readWork(database); const next = structuredClone(current); const result = change(next); const revision = current.revision + 1; const update = await database.collection<WorkDocument>("work_state").replaceOne({ _id: "work", revision: current.revision }, { ...next, revision }); if (update.modifiedCount === 1) return structuredClone(result); } throw new AppError(409, "WORK_CONFLICT", "The project changed during this request. Try again."); }
function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
