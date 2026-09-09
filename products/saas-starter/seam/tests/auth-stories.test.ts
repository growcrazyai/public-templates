import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("auth states are distinct while recovery remains enumeration-safe", async () => {
  const bad = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({
      email: "owner@example.test",
      password: "wrong-password",
    }),
  });
  const unverified = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({
      email: "admin@example.test",
      password: "correct-horse-battery-staple",
    }),
  });
  const disabled = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({
      email: "member@example.test",
      password: "correct-horse-battery-staple",
    }),
  });
  expect((await bad.json()).error.code).toBe("INVALID_CREDENTIALS");
  expect((await unverified.json()).error.code).toBe("EMAIL_UNVERIFIED");
  expect((await disabled.json()).error.code).toBe("ACCOUNT_DISABLED");

  const known = await api("/api/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email: "owner@example.test" }),
  });
  const unknown = await api("/api/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email: "unknown@example.test" }),
  });
  expect(known.status).toBe(202);
  expect(await known.json()).toEqual(await unknown.json());

  const expiredReset = await api("/api/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({
      token: "expired-reset-token",
      password: "a-new-secure-passphrase",
    }),
  });
  expect(expiredReset.status).toBe(410);
  expect((await expiredReset.json()).error.code).toBe("TOKEN_EXPIRED");
  const expiredSession = await api("/api/auth/session", {
    headers: { authorization: "Bearer expired-session-token" },
  });
  expect(expiredSession.status).toBe(401);
  expect((await expiredSession.json()).error.code).toBe("SESSION_EXPIRED");
});

test("a browser session can sign in, read account state, and sign out", async () => {
  const signedIn = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({
      email: "owner@example.test",
      password: "correct-horse-battery-staple",
    }),
  });
  expect(signedIn.status).toBe(201);
  const cookie = cookieFrom(signedIn);
  expect((await signedIn.json()).data.user).toMatchObject({
    state: "verified",
    activeOrganizationId: "65b000000000000000000001",
  });
  const session = await api("/api/auth/session", { headers: { cookie } });
  expect(session.status).toBe(200);
  expect(
    (await api("/api/auth/sessions", { headers: { cookie } })).status,
  ).toBe(200);
  expect(
    (await api("/api/auth/session", { method: "DELETE", headers: { cookie } }))
      .status,
  ).toBe(204);
  expect((await api("/api/auth/session", { headers: { cookie } })).status).toBe(
    401,
  );
});

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}

function cookieFrom(response: Response) {
  const value = response.headers.get("set-cookie");
  if (!value) throw new Error("sign-in response did not set a session cookie");
  return value.split(";", 1)[0]!;
}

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
