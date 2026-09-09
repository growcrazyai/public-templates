import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("the seeded inbox paginates, resolves item links, and handles read mutations", async () => {
  const first = await json("/api/notifications?limit=5");
  expect(first.data).toHaveLength(5);
  expect(first.data[0].title).toBe("Release checklist changed");
  expect(first.meta.unreadCount).toBe(7);
  const second = await json(
    `/api/notifications?limit=5&cursor=${encodeURIComponent(first.pageInfo.nextCursor)}`,
  );
  const third = await json(
    `/api/notifications?limit=5&cursor=${encodeURIComponent(second.pageInfo.nextCursor)}`,
  );
  const notifications = [...first.data, ...second.data, ...third.data];
  expect(notifications).toHaveLength(12);
  expect(new Set(notifications.map((item) => item.id)).size).toBe(12);

  const expired = notifications.find(
    (item) => item.expiresAt && item.expiresAt < "2026-09-03T10:30:00.000Z",
  );
  const invalid = notifications.find((item) => item.targetValid === false);
  const valid = notifications.find(
    (item) => item.targetValid && !item.expiresAt && item.readAt === null,
  );
  expect(expired).toBeTruthy();
  expect(invalid?.deepLink).toBe("/notes/65afffffffffffffffffffff");
  expect(valid).toBeTruthy();
  expect(
    (await fetch(new URL(`/api/items/${valid.itemId}`, baseUrl))).status,
  ).toBe(200);

  const marked = await json(`/api/notifications/${valid.id}/read`, {
    method: "PATCH",
    body: "{}",
  });
  expect(marked.data.readAt).toEqual(expect.any(String));
  const afterOne = await json("/api/notifications?limit=5");
  expect(afterOne.meta.unreadCount).toBe(6);
  const all = await json("/api/notifications/read-all", {
    method: "POST",
    body: "{}",
  });
  expect(all.data.markedRead).toBe(6);

  const created = await json("/api/notifications", {
    method: "POST",
    body: JSON.stringify({
      title: "Seam arrival",
      body: "A deterministic new inbox arrival.",
      deepLink: `/notes/${valid.itemId}`,
      itemId: valid.itemId,
      expiresAt: null,
    }),
  });
  expect(created.data).toMatchObject({
    title: "Seam arrival",
    readAt: null,
    targetValid: true,
  });
  const afterCreate = await json("/api/notifications?limit=5");
  expect(afterCreate.meta.unreadCount).toBe(1);
  expect(afterCreate.data[0].id).toBe(created.data.id);
});

async function json(path: string, init: RequestInit = {}) {
  const response = await fetch(new URL(path, baseUrl), {
    ...init,
    headers: {
      accept: "application/json",
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
    signal: AbortSignal.timeout(5_000),
  });
  expect(response.status).toBeLessThan(400);
  return response.json();
}

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}
