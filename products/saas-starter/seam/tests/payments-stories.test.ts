import { createHmac } from "node:crypto";

import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("plans, subscription, invoices, entitlements, checkout, and portal work over the wire", async () => {
  const cookie = await signIn();
  const plans = await api("/api/billing/plans");
  expect(
    (await plans.json()).data.map((plan: { id: string }) => plan.id),
  ).toEqual(["free", "team", "scale"]);
  expect(
    (
      await (
        await api("/api/billing/subscription", { headers: { cookie } })
      ).json()
    ).data,
  ).toMatchObject({
    planId: "team",
    status: "active",
    usage: { seats: 4, seatLimit: 10 },
  });
  expect(
    (await (await api("/api/billing/invoices", { headers: { cookie } })).json())
      .data,
  ).toHaveLength(2);
  expect(
    (
      await (
        await api("/api/billing/entitlements/team-sharing", {
          headers: { cookie },
        })
      ).json()
    ).data.allowed,
  ).toBe(true);
  expect(
    (
      await (
        await api("/api/billing/entitlements/advanced-controls", {
          headers: { cookie },
        })
      ).json()
    ).data.allowed,
  ).toBe(false);

  const checkout = await api("/api/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ planId: "scale", interval: "yearly" }),
    headers: { cookie },
  });
  expect(checkout.status).toBe(201);
  expect((await checkout.json()).data).toMatchObject({
    provider: "fake",
    state: "pending",
    url: expect.stringContaining("/checkout/success"),
  });
  const portal = await api("/api/billing/portal", {
    method: "POST",
    body: "{}",
    headers: { cookie },
  });
  expect((await portal.json()).data.url).toBe(
    "/settings/billing?portal=returned",
  );
});

test("signed webhook delivery is idempotent and ordered", async () => {
  const latest = {
    eventId: "evt_seam_latest",
    createdAt: "2026-09-03T14:00:00.000Z",
    type: "subscription.updated",
    organizationId: "65b000000000000000000001",
    status: "trialing",
  };
  const older = {
    ...latest,
    eventId: "evt_seam_older",
    createdAt: "2026-09-03T13:00:00.000Z",
    status: "past_due",
  };
  const unsigned = await api("/api/billing/webhook", {
    method: "POST",
    body: JSON.stringify(latest),
  });
  expect(unsigned.status).toBe(401);
  expect((await unsigned.json()).error.code).toBe("WEBHOOK_SIGNATURE_INVALID");
  expect(await disposition(latest)).toBe("applied");
  expect(await disposition(latest)).toBe("duplicate");
  expect(await disposition(older)).toBe("out_of_order");
});

async function disposition(payload: object) {
  const signature = createHmac("sha256", "local-fixture-key")
    .update(JSON.stringify(payload))
    .digest("hex");
  const response = await api("/api/billing/webhook", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "x-demo-signature": signature },
  });
  return (await response.json()).data.disposition;
}

async function signIn() {
  const response = await api("/api/auth/session", {
    method: "POST",
    body: JSON.stringify({
      email: "owner@example.test",
      password: "correct-horse-battery-staple",
    }),
  });
  const cookie = response.headers.get("set-cookie")?.split(";", 1)[0];
  if (!cookie) throw new Error("owner sign-in did not return a session cookie");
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
