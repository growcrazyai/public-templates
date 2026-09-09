import type { Db } from "mongodb";
import { readWork, type MemoryWorkState, type WorkData } from "../tasks/repository.js";
import type { Person, Project } from "./schema.js";
export interface ProjectRepository { list(): Promise<Project[]>; get(id: string): Promise<Project | null>; people(): Promise<Person[]>; }
export function createMemoryProjectRepository(state: MemoryWorkState): ProjectRepository { return makeRepository(() => structuredClone(state.data)); }
export function createMongoProjectRepository(database: Db): ProjectRepository { return makeRepository(() => readWork(database)); }
function makeRepository(read: () => WorkData | Promise<WorkData>): ProjectRepository { return { async list() { const state = await read(); return structuredClone(state.projects); }, async get(id) { const state = await read(); return structuredClone(state.projects.find((project) => project.id === id) ?? null); }, async people() { const state = await read(); return structuredClone(state.people); } }; }
