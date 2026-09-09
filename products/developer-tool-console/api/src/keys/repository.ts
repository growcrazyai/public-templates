import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ObjectId, type Db } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { UsageRecord } from "../usage/schema.js";
import type {
  ApiKey,
  ApiScope,
  CreateApiKeyInput,
  RevealedApiKey,
} from "./schema.js";

export type StoredApiKey = ApiKey & { secretHash: string };
export type ConsoleData = {
  revision: number;
  keys: StoredApiKey[];
  usage: UsageRecord[];
};
export type MemoryConsoleState = { data: ConsoleData; sequence: number };
export interface KeyRepository {
  list(): Promise<ApiKey[]>;
  create(input: CreateApiKeyInput): Promise<RevealedApiKey>;
  rotate(id: string): Promise<RevealedApiKey | null>;
  revoke(id: string): Promise<ApiKey | null>;
  verifyAndRecord(
    secret: string,
    scope: ApiScope,
    endpoint: string,
    method: "GET" | "POST",
  ): Promise<ApiKey>;
}

export function createMemoryConsoleState(
  initial: ConsoleData,
): MemoryConsoleState {
  return { data: structuredClone(initial), sequence: 0 };
}

export function publicKey({
  secretHash: _secretHash,
  ...value
}: StoredApiKey): ApiKey {
  return structuredClone(value);
}
const digest = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
const secret = () => `sk_live_${randomBytes(24).toString("base64url")}`;
const equalDigest = (left: string, right: string) => {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};

function makeRepository(
  read: () => ConsoleData | Promise<ConsoleData>,
  mutate: <T>(change: (data: ConsoleData) => T) => Promise<T>,
): KeyRepository {
  return {
    async list() {
      return (await read()).keys.map(publicKey);
    },
    async create(input) {
      const raw = secret();
      return mutate((data) => {
        const createdAt = new Date().toISOString();
        const stored: StoredApiKey = {
          id: new ObjectId().toHexString(),
          name: input.name,
          prefix: raw.slice(0, 12),
          scopes: input.scopes,
          status: "active",
          createdAt,
          lastUsedAt: null,
          rotatedAt: null,
          revokedAt: null,
          secretHash: digest(raw),
        };
        data.keys.push(stored);
        return { key: publicKey(stored), secret: raw };
      });
    },
    rotate(id) {
      const raw = secret();
      return mutate((data) => {
        const current = data.keys.find((item) => item.id === id);
        if (!current) return null;
        if (current.rotatedAt)
          throw new AppError(
            409,
            "KEY_ALREADY_ROTATED",
            "This key has already been rotated. Create a new key if another secret is required.",
          );
        if (current.status === "revoked")
          throw new AppError(
            409,
            "KEY_REVOKED",
            "A revoked key cannot be rotated.",
          );
        current.secretHash = digest(raw);
        current.prefix = raw.slice(0, 12);
        current.rotatedAt = new Date().toISOString();
        current.lastUsedAt = null;
        return { key: publicKey(current), secret: raw };
      });
    },
    revoke(id) {
      return mutate((data) => {
        const current = data.keys.find((item) => item.id === id);
        if (!current) return null;
        if (current.status !== "revoked") {
          current.status = "revoked";
          current.revokedAt = new Date().toISOString();
        }
        return publicKey(current);
      });
    },
    verifyAndRecord(raw, scope, endpoint, method) {
      return mutate((data) => {
        const secretHash = digest(raw);
        const current = data.keys.find((item) =>
          equalDigest(item.secretHash, secretHash),
        );
        if (!current || current.status !== "active")
          throw new AppError(
            401,
            "INVALID_API_KEY",
            "The API key is missing, invalid, or revoked.",
          );
        if (!current.scopes.includes(scope))
          throw new AppError(
            403,
            "INSUFFICIENT_SCOPE",
            `This endpoint requires the ${scope} scope.`,
          );
        const now = new Date().toISOString();
        const date = now.slice(0, 10);
        current.lastUsedAt = now;
        const existing = data.usage.find(
          (item) =>
            item.keyId === current.id &&
            item.date === date &&
            item.endpoint === endpoint &&
            item.method === method,
        );
        if (existing) existing.requestCount += 1;
        else
          data.usage.push({
            id: new ObjectId().toHexString(),
            keyId: current.id,
            date,
            endpoint,
            method,
            requestCount: 1,
          });
        return publicKey(current);
      });
    },
  };
}

export function createMemoryKeyRepository(
  state: MemoryConsoleState,
): KeyRepository {
  return makeRepository(
    () => structuredClone(state.data),
    async (change) => {
      const next = structuredClone(state.data);
      const result = change(next);
      next.revision += 1;
      state.data = next;
      state.sequence += 1;
      return structuredClone(result);
    },
  );
}
export function createMongoKeyRepository(database: Db): KeyRepository {
  return makeRepository(
    () => readConsole(database),
    (change) => mutateConsole(database, change),
  );
}

type ConsoleDocument = ConsoleData & { _id: "console" };
export async function readConsole(database: Db): Promise<ConsoleData> {
  const document = await database
    .collection<ConsoleDocument>("console_state")
    .findOne({ _id: "console" });
  if (!document) throw new Error("console state is not seeded");
  const { _id: _ignored, ...data } = document;
  return data;
}
export async function mutateConsole<T>(
  database: Db,
  change: (data: ConsoleData) => T,
): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await readConsole(database);
    const next = structuredClone(current);
    const result = change(next);
    next.revision = current.revision + 1;
    const write = await database
      .collection<ConsoleDocument>("console_state")
      .replaceOne({ _id: "console", revision: current.revision }, next);
    if (write.modifiedCount === 1) return structuredClone(result);
  }
  throw new AppError(
    409,
    "CONSOLE_CONFLICT",
    "The console changed during this request. Try again.",
  );
}
