import { AppError } from "../errors/app-error.js";
import type { ProjectRepository } from "./repository.js";
export function createProjectService(repository: ProjectRepository) { return { list: () => repository.list(), people: () => repository.people(), async get(id: string) { const project = await repository.get(id); if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found."); return project; } }; }
export type ProjectService = ReturnType<typeof createProjectService>;
