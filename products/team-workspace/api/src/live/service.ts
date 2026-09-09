import { ObjectId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { LiveRepository } from "./repository.js";
import type { LiveUser, Permission } from "./schema.js";

export type ChannelClaims = { token: string; user: LiveUser; projectId: string; noteId: string; permission: Permission; expiresAt: number };

export function createLiveService(repository: LiveRepository, options: { staleAfterMs?: number } = {}) {
  const tokens = new Map<string, ChannelClaims>();
  const revokedListeners = new Set<(projectId: string, userId: string) => void>();
  const staleAfterMs = options.staleAfterMs ?? 30_000;

  async function authorize(userId: string, projectId: string) {
    const access = await repository.permission(projectId, userId);
    if (!access) throw new AppError(403, "ROOM_ACCESS_DENIED", "You do not have access to this project.");
    if (access.status === "revoked") throw new AppError(403, "ROOM_ACCESS_REVOKED", "Your access to this project was revoked.");
    return access.permission;
  }

  return {
    staleAfterMs,
    authenticate(authorization: string | undefined) {
      const session = authorization?.match(/^Bearer (threadspace-(?:ada|lin)-demo)$/)?.[1];
      const userId = session === "threadspace-ada-demo"
        ? "67a000000000000000000001"
        : session === "threadspace-lin-demo"
          ? "67a000000000000000000002"
          : null;
      if (!userId) throw new AppError(401, "DEMO_SESSION_REQUIRED", "Choose a valid demo session.");
      return userId;
    },
    async listProjects(userId: string) {
      await requireUser(repository, userId);
      return repository.listProjects(userId);
    },
    async listNotes(userId: string, projectId: string) {
      await authorize(userId, projectId);
      return repository.listNotes(projectId);
    },
    async getNote(userId: string, noteId: string) {
      const note = await repository.getNote(noteId);
      if (!note) throw new AppError(404, "SHARED_NOTE_NOT_FOUND", "Shared note not found.");
      const permission = await authorize(userId, note.projectId);
      return { note, permission };
    },
    async issueToken(userId: string, projectId: string, noteId: string) {
      const user = await requireUser(repository, userId);
      const note = await repository.getNote(noteId);
      if (!note || note.projectId !== projectId) throw new AppError(404, "SHARED_NOTE_NOT_FOUND", "Shared note not found.");
      const permission = await authorize(userId, projectId);
      const token = new ObjectId().toHexString();
      const claims = { token, user, projectId, noteId, permission, expiresAt: Date.now() + 300_000 };
      tokens.set(token, claims);
      return { token, permission, expiresInSeconds: 300 };
    },
    async consumeToken(token: string) {
      const claims = tokens.get(token);
      tokens.delete(token);
      if (!claims || claims.expiresAt <= Date.now()) return null;
      const permission = await authorize(claims.user.id, claims.projectId).catch(() => null);
      return permission ? { ...claims, permission } : null;
    },
    async currentNote(claims: ChannelClaims) {
      const note = await repository.getNote(claims.noteId);
      if (!note) throw new AppError(404, "SHARED_NOTE_NOT_FOUND", "Shared note not found.");
      return note;
    },
    async edit(claims: ChannelClaims, content: string, revision: number) {
      if (claims.permission !== "editor") throw new AppError(403, "VIEWER_READ_ONLY", "Viewers cannot edit shared notes.");
      return repository.saveNote(claims.noteId, content, revision, claims.user.id);
    },
    async revoke(requesterId: string, projectId: string, userId: string) {
      if (await authorize(requesterId, projectId) !== "editor") throw new AppError(403, "MEMBER_ADMIN_DENIED", "Only editors can revoke room access.");
      const project = await repository.revoke(projectId, userId);
      if (!project) throw new AppError(404, "MEMBERSHIP_NOT_FOUND", "Project membership not found.");
      for (const listener of revokedListeners) listener(projectId, userId);
      return { userId, status: "revoked" as const };
    },
    onRevoke(listener: (projectId: string, userId: string) => void) {
      revokedListeners.add(listener);
      return () => revokedListeners.delete(listener);
    },
  };
}

async function requireUser(repository: LiveRepository, id: string) {
  const user = await repository.getUser(id);
  if (!user) throw new AppError(401, "DEMO_USER_REQUIRED", "Choose a valid demo user.");
  return user;
}

export type LiveService = ReturnType<typeof createLiveService>;
