import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("validation, not-found, and conflict errors use one exact envelope", async () => {
  const validation = await api("/api/notes", { method: "POST", body: JSON.stringify({ title: "" }) });
  expect(validation.status).toBe(400);
  expectEnvelope(await validation.json(), "VALIDATION_ERROR", true);

  const missing = await api("/api/notes/000000000000000000000000");
  expect(missing.status).toBe(404);
  expectEnvelope(await missing.json(), "NOTE_NOT_FOUND", false);

  const created = await api("/api/notes", { method: "POST", body: JSON.stringify({ title: "Conflict proof", body: "One stale writer is enough.", pinned: false }) });
  const original = (await created.json()).data;
  const firstUpdate = await api(`/api/notes/${original.id}`, { method: "PATCH", body: JSON.stringify({ title: "Current title", updatedAt: original.updatedAt }) });
  expect(firstUpdate.status).toBe(200);
  const conflict = await api(`/api/notes/${original.id}`, { method: "PATCH", body: JSON.stringify({ title: "Stale title", updatedAt: original.updatedAt }) });
  expect(conflict.status).toBe(409);
  expectEnvelope(await conflict.json(), "NOTE_CONFLICT", false);
  await api(`/api/notes/${original.id}`, { method: "DELETE" });
});

function expectEnvelope(value: unknown, code: string, fields: boolean) {
  expect(value).toEqual({
    error: {
      code,
      message: expect.any(String),
      ...(fields ? { fields: expect.any(Object) } : {}),
      requestId: expect.any(String),
    },
  });
}

function api(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers },
  });
}
