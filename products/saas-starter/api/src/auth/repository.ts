import type { Collection, Db } from "mongodb";

import type { User } from "./schema.js";

export type StoredUser = User & {
  passwordDigest: string;
  verificationLastSentAt?: string;
};
export type StoredSession = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
};
export type StoredToken = {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  usedAt?: string;
};
export type AuthFixture = {
  users: StoredUser[];
  sessions: StoredSession[];
  resetTokens: StoredToken[];
  verificationTokens: StoredToken[];
};

export interface AuthRepository {
  findUserByEmail(email: string): Promise<StoredUser | null>;
  findUserById(id: string): Promise<StoredUser | null>;
  insertUser(user: StoredUser): Promise<void>;
  updateUser(
    id: string,
    changes: Partial<StoredUser>,
  ): Promise<StoredUser | null>;
  findSessionByTokenHash(tokenHash: string): Promise<StoredSession | null>;
  insertSession(session: StoredSession): Promise<void>;
  listSessions(userId: string): Promise<StoredSession[]>;
  deleteSession(id: string, userId: string): Promise<boolean>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  deleteSessionsForUser(userId: string, exceptId?: string): Promise<void>;
  insertResetToken(token: StoredToken): Promise<void>;
  findResetToken(tokenHash: string): Promise<StoredToken | null>;
  consumeResetToken(tokenHash: string, usedAt: string): Promise<void>;
  insertVerificationToken(token: StoredToken): Promise<void>;
  findVerificationToken(tokenHash: string): Promise<StoredToken | null>;
  consumeVerificationToken(tokenHash: string, usedAt: string): Promise<void>;
}

export function createMemoryAuthRepository(
  initial: AuthFixture,
): AuthRepository {
  const state = structuredClone(initial);
  return {
    async findUserByEmail(email) {
      return clone(state.users.find((user) => user.email === email) ?? null);
    },
    async findUserById(id) {
      return clone(state.users.find((user) => user.id === id) ?? null);
    },
    async insertUser(user) {
      state.users.push(clone(user));
    },
    async updateUser(id, changes) {
      const index = state.users.findIndex((user) => user.id === id);
      const current = state.users[index];
      if (!current) return null;
      state.users[index] = { ...current, ...clone(changes) };
      return clone(state.users[index]!);
    },
    async findSessionByTokenHash(tokenHash) {
      return clone(
        state.sessions.find((session) => session.tokenHash === tokenHash) ??
          null,
      );
    },
    async insertSession(session) {
      state.sessions.push(clone(session));
    },
    async listSessions(userId) {
      return clone(
        state.sessions.filter((session) => session.userId === userId),
      );
    },
    async deleteSession(id, userId) {
      const next = state.sessions.filter(
        (session) => session.id !== id || session.userId !== userId,
      );
      const deleted = next.length !== state.sessions.length;
      state.sessions = next;
      return deleted;
    },
    async deleteSessionByTokenHash(tokenHash) {
      state.sessions = state.sessions.filter(
        (session) => session.tokenHash !== tokenHash,
      );
    },
    async deleteSessionsForUser(userId, exceptId) {
      state.sessions = state.sessions.filter(
        (session) => session.userId !== userId || session.id === exceptId,
      );
    },
    async insertResetToken(token) {
      state.resetTokens.push(clone(token));
    },
    async findResetToken(tokenHash) {
      return clone(
        state.resetTokens.find((token) => token.tokenHash === tokenHash) ??
          null,
      );
    },
    async consumeResetToken(tokenHash, usedAt) {
      const token = state.resetTokens.find(
        (item) => item.tokenHash === tokenHash,
      );
      if (token) token.usedAt = usedAt;
    },
    async insertVerificationToken(token) {
      state.verificationTokens.push(clone(token));
    },
    async findVerificationToken(tokenHash) {
      return clone(
        state.verificationTokens.find(
          (token) => token.tokenHash === tokenHash,
        ) ?? null,
      );
    },
    async consumeVerificationToken(tokenHash, usedAt) {
      const token = state.verificationTokens.find(
        (item) => item.tokenHash === tokenHash,
      );
      if (token) token.usedAt = usedAt;
    },
  };
}

export function createMongoAuthRepository(database: Db): AuthRepository {
  const users = database.collection<StoredUser>("users");
  const sessions = database.collection<StoredSession>("sessions");
  const resetTokens = database.collection<StoredToken>("password_reset_tokens");
  const verificationTokens = database.collection<StoredToken>(
    "verification_tokens",
  );
  return {
    findUserByEmail: (email) => withoutMongoId(users.findOne({ email })),
    findUserById: (id) => withoutMongoId(users.findOne({ id })),
    async insertUser(user) {
      await users.insertOne(user as StoredUser & { _id?: never });
    },
    async updateUser(id, changes) {
      return withoutMongoId(
        users.findOneAndUpdate(
          { id },
          { $set: changes },
          { returnDocument: "after" },
        ),
      );
    },
    findSessionByTokenHash: (tokenHash) =>
      withoutMongoId(sessions.findOne({ tokenHash })),
    async insertSession(session) {
      await sessions.insertOne(session as StoredSession & { _id?: never });
    },
    listSessions: async (userId) =>
      (await sessions.find({ userId }).sort({ createdAt: -1 }).toArray()).map(
        stripMongoId,
      ),
    async deleteSession(id, userId) {
      return (await sessions.deleteOne({ id, userId })).deletedCount === 1;
    },
    async deleteSessionByTokenHash(tokenHash) {
      await sessions.deleteOne({ tokenHash });
    },
    async deleteSessionsForUser(userId, exceptId) {
      await sessions.deleteMany({
        userId,
        ...(exceptId ? { id: { $ne: exceptId } } : {}),
      });
    },
    async insertResetToken(token) {
      await resetTokens.insertOne(token as StoredToken & { _id?: never });
    },
    findResetToken: (tokenHash) =>
      withoutMongoId(resetTokens.findOne({ tokenHash })),
    async consumeResetToken(tokenHash, usedAt) {
      await resetTokens.updateOne({ tokenHash }, { $set: { usedAt } });
    },
    async insertVerificationToken(token) {
      await verificationTokens.insertOne(
        token as StoredToken & { _id?: never },
      );
    },
    findVerificationToken: (tokenHash) =>
      withoutMongoId(verificationTokens.findOne({ tokenHash })),
    async consumeVerificationToken(tokenHash, usedAt) {
      await verificationTokens.updateOne({ tokenHash }, { $set: { usedAt } });
    },
  };
}

async function withoutMongoId<T>(
  promise: Promise<(T & { _id?: unknown }) | null>,
): Promise<T | null> {
  const value = await promise;
  return value ? stripMongoId(value) : null;
}

function stripMongoId<T>({
  _id: _ignored,
  ...value
}: T & { _id?: unknown }): T {
  return value as T;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}
