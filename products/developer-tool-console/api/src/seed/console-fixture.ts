import type { ConsoleData, StoredApiKey } from "../keys/repository.js";
import type { ApiKey } from "../keys/schema.js";
import type { UsageRecord } from "../usage/schema.js";

const key = (value: StoredApiKey): StoredApiKey => value;
const keyRows: StoredApiKey[] = [
  key({
    id: "78a000000000000000000001",
    name: "Production read path",
    prefix: "sk_live_prod",
    scopes: ["profile:read", "projects:read", "usage:read"],
    status: "active",
    createdAt: "2026-07-18T10:00:00.000Z",
    lastUsedAt: "2026-09-03T08:42:00.000Z",
    rotatedAt: null,
    revokedAt: null,
    secretHash:
      "10a1c51f0de32334f21817354b63abb14ae7e3b67a3ccf29a16cdf487cca70d4",
  }),
  key({
    id: "78a000000000000000000002",
    name: "Webhook verifier",
    prefix: "sk_live_hook",
    scopes: ["events:read"],
    status: "active",
    createdAt: "2026-07-25T14:30:00.000Z",
    lastUsedAt: "2026-09-03T07:16:00.000Z",
    rotatedAt: null,
    revokedAt: null,
    secretHash:
      "20a1c51f0de32334f21817354b63abb14ae7e3b67a3ccf29a16cdf487cca70d4",
  }),
  key({
    id: "78a000000000000000000003",
    name: "Staging workspace",
    prefix: "sk_live_stage",
    scopes: ["profile:read", "events:read", "projects:read"],
    status: "active",
    createdAt: "2026-08-02T09:15:00.000Z",
    lastUsedAt: "2026-09-02T18:05:00.000Z",
    rotatedAt: "2026-08-20T11:20:00.000Z",
    revokedAt: null,
    secretHash:
      "30a1c51f0de32334f21817354b63abb14ae7e3b67a3ccf29a16cdf487cca70d4",
  }),
  key({
    id: "78a000000000000000000004",
    name: "Retired local CLI",
    prefix: "sk_live_local",
    scopes: ["profile:read"],
    status: "revoked",
    createdAt: "2026-06-14T12:00:00.000Z",
    lastUsedAt: "2026-08-11T16:24:00.000Z",
    rotatedAt: null,
    revokedAt: "2026-08-12T09:00:00.000Z",
    secretHash:
      "40a1c51f0de32334f21817354b63abb14ae7e3b67a3ccf29a16cdf487cca70d4",
  }),
  key({
    id: "78a000000000000000000005",
    name: "Audit export trial",
    prefix: "sk_live_audit",
    scopes: ["usage:read"],
    status: "active",
    createdAt: "2026-09-01T10:10:00.000Z",
    lastUsedAt: null,
    rotatedAt: null,
    revokedAt: null,
    secretHash:
      "50a1c51f0de32334f21817354b63abb14ae7e3b67a3ccf29a16cdf487cca70d4",
  }),
];

const endpoints = [
  { endpoint: "/api/demo/profile", method: "GET" as const },
  { endpoint: "/api/projects", method: "GET" as const },
  { endpoint: "/api/events", method: "GET" as const },
  { endpoint: "/api/events", method: "POST" as const },
];

const usageRows: UsageRecord[] = Array.from({ length: 30 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 7, 5 + day)).toISOString().slice(0, 10);
  return endpoints.map((entry, endpointIndex) => ({
    id: `seed-${date}-${endpointIndex}`,
    keyId: keyRows[(day + endpointIndex) % 3]!.id,
    date,
    endpoint: entry.endpoint,
    method: entry.method,
    requestCount: 18 + ((day * 17 + endpointIndex * 23) % 91),
  }));
}).flat();

export const apiKeys: ApiKey[] = keyRows.map(
  ({ secretHash: _secretHash, ...item }) => item,
);
export const usageRecords = usageRows;
export const consoleFixture: ConsoleData = {
  revision: 1,
  keys: keyRows,
  usage: usageRows,
};
