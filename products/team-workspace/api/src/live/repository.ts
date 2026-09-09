import type { LiveUser, Permission, Project, SharedNote } from "./schema.js";
import { ObjectId, type Collection, type WithId } from "mongodb";

export type LiveFixture = { users: LiveUser[]; projects: Project[]; notes: SharedNote[] };
export type SaveNoteResult = { kind: "saved"; note: SharedNote } | { kind: "conflict"; note: SharedNote };

export interface LiveRepository {
  getUser(id: string): Promise<LiveUser | null>;
  listProjects(userId: string): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  listNotes(projectId: string): Promise<SharedNote[]>;
  getNote(id: string): Promise<SharedNote | null>;
  permission(projectId: string, userId: string): Promise<{ permission: Permission; status: "active" | "revoked" } | null>;
  saveNote(id: string, content: string, revision: number, userId: string): Promise<SaveNoteResult>;
  revoke(projectId: string, userId: string): Promise<Project | null>;
}

export type LiveUserDocument = Omit<LiveUser, "id">;
export type ProjectDocument = Omit<Project, "id">;
export type SharedNoteDocument = Omit<SharedNote, "id">;

function fromDocument<T extends { id: string }>(document: WithId<Omit<T, "id">>): T {
  const { _id, ...value } = document;
  return { ...value, id: _id.toHexString() } as unknown as T;
}

export function createMongoLiveRepository(collections: {
  users: Collection<LiveUserDocument>;
  projects: Collection<ProjectDocument>;
  sharedNotes: Collection<SharedNoteDocument>;
}): LiveRepository {
  return {
    async getUser(id) {
      const document = await collections.users.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument<LiveUser>(document) : null;
    },
    async listProjects(userId) {
      return (await collections.projects.find({ memberships: { $elemMatch: { userId, status: "active" } } }).sort({ createdAt: 1 }).toArray()).map((item) => fromDocument<Project>(item));
    },
    async getProject(id) {
      const document = await collections.projects.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument<Project>(document) : null;
    },
    async listNotes(projectId) {
      return (await collections.sharedNotes.find({ projectId }).sort({ updatedAt: -1, _id: 1 }).toArray()).map((item) => fromDocument<SharedNote>(item));
    },
    async getNote(id) {
      const document = await collections.sharedNotes.findOne({ _id: new ObjectId(id) });
      return document ? fromDocument<SharedNote>(document) : null;
    },
    async permission(projectId, userId) {
      const project = await collections.projects.findOne({ _id: new ObjectId(projectId), "memberships.userId": userId });
      const member = project?.memberships.find((item) => item.userId === userId);
      return member ? { permission: member.permission, status: member.status } : null;
    },
    async saveNote(id, content, revision, userId) {
      const updatedAt = new Date().toISOString();
      const document = await collections.sharedNotes.findOneAndUpdate(
        { _id: new ObjectId(id), revision },
        { $set: { content, updatedBy: userId, updatedAt }, $inc: { revision: 1 } },
        { returnDocument: "after" },
      );
      if (document) return { kind: "saved", note: fromDocument<SharedNote>(document) };
      const current = await collections.sharedNotes.findOne({ _id: new ObjectId(id) });
      if (!current) throw new Error("Shared note missing during save");
      return { kind: "conflict", note: fromDocument<SharedNote>(current) };
    },
    async revoke(projectId, userId) {
      const document = await collections.projects.findOneAndUpdate(
        { _id: new ObjectId(projectId), "memberships.userId": userId },
        { $set: { "memberships.$.status": "revoked" } },
        { returnDocument: "after" },
      );
      return document ? fromDocument<Project>(document) : null;
    },
  };
}

export function createMemoryLiveRepository(initial: LiveFixture): LiveRepository {
  const fixture = structuredClone(initial);
  return {
    async getUser(id) { return structuredClone(fixture.users.find((user) => user.id === id) ?? null); },
    async listProjects(userId) { return structuredClone(fixture.projects.filter((project) => project.memberships.some((member) => member.userId === userId && member.status === "active"))); },
    async getProject(id) { return structuredClone(fixture.projects.find((project) => project.id === id) ?? null); },
    async listNotes(projectId) { return structuredClone(fixture.notes.filter((note) => note.projectId === projectId)); },
    async getNote(id) { return structuredClone(fixture.notes.find((note) => note.id === id) ?? null); },
    async permission(projectId, userId) {
      const member = fixture.projects.find((project) => project.id === projectId)?.memberships.find((item) => item.userId === userId);
      return member ? structuredClone({ permission: member.permission, status: member.status }) : null;
    },
    async saveNote(id, content, revision, userId) {
      const index = fixture.notes.findIndex((note) => note.id === id);
      const current = fixture.notes[index];
      if (!current) throw new Error("Shared note missing during save");
      if (current.revision !== revision) return { kind: "conflict", note: structuredClone(current) };
      const note = { ...current, content, revision: revision + 1, updatedBy: userId, updatedAt: new Date().toISOString() };
      fixture.notes[index] = note;
      return { kind: "saved", note: structuredClone(note) };
    },
    async revoke(projectId, userId) {
      const project = fixture.projects.find((item) => item.id === projectId);
      const member = project?.memberships.find((item) => item.userId === userId);
      if (!project || !member) return null;
      member.status = "revoked";
      return structuredClone(project);
    },
  };
}
