import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const taskStatuses = ["todo", "in-progress", "blocked", "done"] as const;
export const taskPriorities = ["low", "medium", "high", "urgent"] as const;
export const taskSchema = z.object({ id: z.string(), projectId: z.string(), title: z.string(), description: z.string(), status: z.enum(taskStatuses), priority: z.enum(taskPriorities), assigneeId: z.string(), dueDate: z.iso.date(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime() }).strict();
export const listTasksQuerySchema = z.object({ projectId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""), assigneeId: z.string().regex(/^[a-f0-9]{24}$/).or(z.literal("")).default(""), status: z.union([z.enum(taskStatuses), z.literal("")]).default(""), sort: z.enum(["due-asc", "updated-desc", "priority-desc"]).default("due-asc"), page: z.coerce.number().int().positive().default(1) }).strict();
export const createTaskSchema = z.object({ projectId: z.string().regex(/^[a-f0-9]{24}$/), title: z.string().trim().min(3, "Enter a task title").max(140), description: z.string().trim().min(10, "Add a little more detail").max(1200), priority: z.enum(taskPriorities), assigneeId: z.string().regex(/^[a-f0-9]{24}$/), dueDate: z.iso.date() }).strict();
export const taskParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const updateTaskStatusSchema = z.object({ status: z.enum(taskStatuses), updatedAt: z.iso.datetime() }).strict();
export type Task = z.infer<typeof taskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
