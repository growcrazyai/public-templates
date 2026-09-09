import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

import { AppError } from "../errors/app-error.js";
import {
  passwordResetEmail,
  verificationEmail,
  type AuthDeliveryAdapter,
} from "./email-templates.js";
import type {
  AuthRepository,
  StoredSession,
  StoredToken,
  StoredUser,
} from "./repository.js";
import type { RegistrationInput, SignInInput, User } from "./schema.js";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_DURATION_MS = 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export type Authenticated = {
  user: User;
  session: StoredSession;
  tokenHash: string;
};

export function createAuthService(
  repository: AuthRepository,
  deliver: AuthDeliveryAdapter = async () => undefined,
) {
  return {
    async signIn(input: SignInInput) {
      const user = await repository.findUserByEmail(input.email);
      if (!user || !verifyPassword(input.password, user.passwordDigest)) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Email or password is incorrect.",
        );
      }
      if (user.state === "disabled")
        throw new AppError(
          403,
          "ACCOUNT_DISABLED",
          "This account is disabled.",
        );
      if (user.state === "unverified")
        throw new AppError(
          403,
          "EMAIL_UNVERIFIED",
          "Verify your email before signing in.",
        );
      const token = randomBytes(32).toString("base64url");
      const now = new Date();
      const session: StoredSession = {
        id: randomId(),
        userId: user.id,
        tokenHash: hashToken(token),
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + SESSION_DURATION_MS).toISOString(),
      };
      await repository.insertSession(session);
      return { user: publicUser(user), session, token };
    },

    async authenticate(token: string | undefined): Promise<Authenticated> {
      if (!token)
        throw new AppError(401, "AUTH_REQUIRED", "Sign in to continue.");
      const tokenHash = hashToken(token);
      const session = await repository.findSessionByTokenHash(tokenHash);
      if (!session)
        throw new AppError(401, "AUTH_REQUIRED", "Sign in to continue.");
      if (Date.parse(session.expiresAt) <= Date.now()) {
        await repository.deleteSessionByTokenHash(tokenHash);
        throw new AppError(
          401,
          "SESSION_EXPIRED",
          "Your session expired. Sign in again.",
        );
      }
      const user = await repository.findUserById(session.userId);
      if (!user || user.state === "disabled")
        throw new AppError(
          403,
          "ACCOUNT_DISABLED",
          "This account is disabled.",
        );
      return { user: publicUser(user), session, tokenHash };
    },

    async register(input: RegistrationInput) {
      if (await repository.findUserByEmail(input.email)) {
        throw new AppError(
          409,
          "EMAIL_IN_USE",
          "An account already uses this email.",
        );
      }
      const now = new Date();
      const user: StoredUser = {
        id: randomId(),
        name: input.name,
        email: input.email,
        state: "unverified",
        activeOrganizationId: null,
        createdAt: now.toISOString(),
        passwordDigest: hashPassword(input.password),
        verificationLastSentAt: now.toISOString(),
      };
      await repository.insertUser(user);
      const issued = newToken(user.id, now);
      await repository.insertVerificationToken(issued.stored);
      await deliver(verificationEmail(user.name, user.email, issued.token));
      return publicUser(user);
    },

    async requestPasswordReset(email: string) {
      const user = await repository.findUserByEmail(email);
      if (user && user.state !== "disabled") {
        const issued = newToken(user.id, new Date());
        await repository.insertResetToken(issued.stored);
        await deliver(passwordResetEmail(user.name, user.email, issued.token));
      }
      return { accepted: true as const };
    },

    async resetPassword(token: string, password: string) {
      const stored = await validToken(
        repository.findResetToken(hashToken(token)),
      );
      await repository.updateUser(stored.userId, {
        passwordDigest: hashPassword(password),
      });
      await repository.deleteSessionsForUser(stored.userId);
      await repository.consumeResetToken(
        stored.tokenHash,
        new Date().toISOString(),
      );
      return { reset: true as const };
    },

    async verifyEmail(token: string) {
      const stored = await validToken(
        repository.findVerificationToken(hashToken(token)),
      );
      const user = await repository.updateUser(stored.userId, {
        state: "verified",
      });
      await repository.consumeVerificationToken(
        stored.tokenHash,
        new Date().toISOString(),
      );
      if (!user)
        throw new AppError(
          400,
          "TOKEN_INVALID",
          "This verification link is invalid.",
        );
      return publicUser(user);
    },

    async resendVerification(email: string) {
      const user = await repository.findUserByEmail(email);
      if (!user || user.state !== "unverified")
        return { accepted: true as const };
      const lastSent = user.verificationLastSentAt
        ? Date.parse(user.verificationLastSentAt)
        : 0;
      if (Date.now() - lastSent < RESEND_COOLDOWN_MS) {
        throw new AppError(
          429,
          "RESEND_COOLDOWN",
          "Wait a minute before requesting another email.",
        );
      }
      const now = new Date();
      await repository.updateUser(user.id, {
        verificationLastSentAt: now.toISOString(),
      });
      const issued = newToken(user.id, now);
      await repository.insertVerificationToken(issued.stored);
      await deliver(verificationEmail(user.name, user.email, issued.token));
      return { accepted: true as const };
    },

    async updateProfile(userId: string, name: string) {
      const user = await repository.updateUser(userId, { name });
      if (!user)
        throw new AppError(404, "ACCOUNT_NOT_FOUND", "Account not found.");
      return publicUser(user);
    },

    async changePassword(
      userId: string,
      currentSessionId: string,
      currentPassword: string,
      password: string,
    ) {
      const user = await repository.findUserById(userId);
      if (!user || !verifyPassword(currentPassword, user.passwordDigest)) {
        throw new AppError(
          400,
          "CURRENT_PASSWORD_INVALID",
          "The current password is incorrect.",
        );
      }
      await repository.updateUser(userId, {
        passwordDigest: hashPassword(password),
      });
      await repository.deleteSessionsForUser(userId, currentSessionId);
      return { changed: true as const };
    },

    async listSessions(current: StoredSession) {
      const sessions = await repository.listSessions(current.userId);
      const active = sessions.filter(
        (session) => Date.parse(session.expiresAt) > Date.now(),
      );
      await Promise.all(
        sessions
          .filter((session) => Date.parse(session.expiresAt) <= Date.now())
          .map((session) =>
            repository.deleteSession(session.id, session.userId),
          ),
      );
      return active.map((session) => ({
        id: session.id,
        expiresAt: session.expiresAt,
        current: session.id === current.id,
      }));
    },

    revokeSession: (id: string, userId: string) =>
      repository.deleteSession(id, userId),
    signOut: (tokenHash: string) =>
      repository.deleteSessionByTokenHash(tokenHash),
    repository,
  };
}

async function validToken(token: Promise<StoredToken | null>) {
  const stored = await token;
  if (!stored || stored.usedAt)
    throw new AppError(
      400,
      "TOKEN_INVALID",
      "This link is invalid or already used.",
    );
  if (Date.parse(stored.expiresAt) <= Date.now())
    throw new AppError(410, "TOKEN_EXPIRED", "This link has expired.");
  return stored;
}

function newToken(
  userId: string,
  now: Date,
): { token: string; stored: StoredToken } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    stored: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(now.getTime() + TOKEN_DURATION_MS).toISOString(),
    },
  };
}

export function hashPassword(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function verifyPassword(password: string, digest: string) {
  const [salt, expectedHex] = digest.split(":");
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function randomId() {
  return randomBytes(12).toString("hex");
}

function publicUser({
  passwordDigest: _password,
  verificationLastSentAt: _sent,
  ...user
}: StoredUser): User {
  return user;
}
