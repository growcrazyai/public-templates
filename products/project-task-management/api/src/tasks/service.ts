import { AppError } from "../errors/app-error.js";
import type { TaskRepository } from "./repository.js";
import type { CreateTaskInput, ListTasksQuery, UpdateTaskStatusInput } from "./schema.js";
export function createTaskService(repository: TaskRepository) { async function get(id: string) { const task = await repository.get(id); if (!task) throw new AppError(404, "TASK_NOT_FOUND", "Task not found."); return task; } return { list: (query: unknown) => repository.list(query as ListTasksQuery), get, create: (input: CreateTaskInput) => repository.create(input), async updateStatus(id: string, input: UpdateTaskStatusInput) { const task = await repository.updateStatus(id, input); if (!task) throw new AppError(404, "TASK_NOT_FOUND", "Task not found."); return task; } }; }
export type TaskService = ReturnType<typeof createTaskService>;
