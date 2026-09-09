import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl)
  throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("created credentials authenticate, record usage, rotate once, and reject stale secrets", async () => {
  const created = await api("/api/keys", {
    method: "POST",
    body: JSON.stringify({
      name: "Seam release verifier",
      scopes: ["profile:read"],
    }),
  });
  expect(created.status).toBe(201);
  const first = (await created.json()).data;
  expect(first.secret).toMatch(/^sk_live_/);

  const guarded = await api("/api/demo/profile", {
    headers: { authorization: `Bearer ${first.secret}` },
  });
  expect(guarded.status).toBe(200);
  expect((await guarded.json()).data.keyId).toBe(first.key.id);
  const usage = await api(`/api/usage?keyId=${first.key.id}`);
  expect((await usage.json()).data).toEqual([
    expect.objectContaining({
      endpoint: "/api/demo/profile",
      method: "GET",
      requestCount: 1,
    }),
  ]);

  const rotated = await api(`/api/keys/${first.key.id}/rotate`, {
    method: "POST",
    body: "{}",
  });
  expect(rotated.status).toBe(200);
  const replacement = (await rotated.json()).data;
  expect(replacement.secret).not.toBe(first.secret);
  expect(
    (
      await api("/api/demo/profile", {
        headers: { authorization: `Bearer ${first.secret}` },
      })
    ).status,
  ).toBe(401);
  expect(
    (
      await api("/api/demo/profile", {
        headers: { authorization: `Bearer ${replacement.secret}` },
      })
    ).status,
  ).toBe(200);

  const repeated = await api(`/api/keys/${first.key.id}/rotate`, {
    method: "POST",
    body: "{}",
    headers: { "x-request-id": "req-seam-repeat-rotate" },
  });
  expect(repeated.status).toBe(409);
  expect(await repeated.json()).toEqual({
    error: {
      code: "KEY_ALREADY_ROTATED",
      message:
        "This key has already been rotated. Create a new key if another secret is required.",
      requestId: "req-seam-repeat-rotate",
    },
  });
});

function api(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    headers: {
      accept: "application/json",
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });
}
