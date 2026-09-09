import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();
const ownerPassword = "correct-horse-battery-staple";

test("an owner lists, switches, creates, and invites while a viewer is refused", async () => {
  const ownerCookie = await signIn("owner@example.test");
  const seeded = await api("/api/orgs", { headers: { cookie: ownerCookie } });
  const seededData = (await seeded.json()).data;
  expect(seededData).toHaveLength(2);
  expect(
    seededData.map(
      (item: { membership: { role: string } }) => item.membership.role,
    ),
  ).toEqual(["owner", "owner"]);

  const switched = await api("/api/orgs/65b000000000000000000002/switch", {
    method: "POST",
    body: "{}",
    headers: { cookie: ownerCookie },
  });
  expect((await switched.json()).data.activeOrganizationId).toBe(
    "65b000000000000000000002",
  );
  const restored = await api("/api/orgs/65b000000000000000000001/switch", {
    method: "POST",
    body: "{}",
    headers: { cookie: ownerCookie },
  });
  expect(restored.status).toBe(200);

  const created = await api("/api/orgs", {
    method: "POST",
    body: JSON.stringify({ name: "Launch Room" }),
    headers: { cookie: ownerCookie },
  });
  expect(created.status).toBe(201);
  const createdData = (await created.json()).data;
  expect(createdData.membership.role).toBe("owner");
  const freeSubscription = await api("/api/billing/subscription", {
    headers: { cookie: ownerCookie },
  });
  expect((await freeSubscription.json()).data).toMatchObject({
    organizationId: createdData.organization.id,
    planId: "free",
    status: "free",
  });
  await api("/api/orgs/65b000000000000000000001/switch", {
    method: "POST",
    body: "{}",
    headers: { cookie: ownerCookie },
  });

  const invitation = await api(
    "/api/orgs/65b000000000000000000001/invitations",
    {
      method: "POST",
      body: JSON.stringify({
        email: "new-member@example.test",
        role: "member",
      }),
      headers: { cookie: ownerCookie },
    },
  );
  expect(invitation.status).toBe(201);
  expect((await invitation.json()).data).toMatchObject({
    role: "member",
    status: "pending",
  });

  const viewerCookie = await signIn("viewer@example.test");
  const forbidden = await api(
    "/api/orgs/65b000000000000000000001/invitations",
    {
      method: "POST",
      body: JSON.stringify({ email: "blocked@example.test", role: "member" }),
      headers: { cookie: viewerCookie },
    },
  );
  expect(forbidden.status).toBe(403);
  expect((await forbidden.json()).error.code).toBe("ROLE_REQUIRED");
});

async function signIn(email: string) {
  const response = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({ email, password: ownerPassword }),
  });
  const cookie = response.headers.get("set-cookie")?.split(";", 1)[0];
  if (!cookie) throw new Error(`sign-in failed for ${email}`);
  return cookie;
}

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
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
