import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("seeded notes complete a full resource cycle over the wire", async () => {
  const seeded = await request("/api/notes?page=1&sort=updated-desc&q=");
  expect(seeded.status).toBe(200);
  const collection = await seeded.json();
  expect(collection.pageInfo).toMatchObject({ page: 1, pageSize: 10, total: 18, hasNext: true });
  expect(collection.data).toHaveLength(10);

  const filtered = await request("/api/notes?q=Release&sort=title-asc&page=1");
  expect(filtered.status).toBe(200);
  expect((await filtered.json()).pageInfo).toMatchObject({ total: 1, hasNext: false });

  const created = await request("/api/notes", {
    method: "POST",
    body: JSON.stringify({ title: "Seam journey note", body: "Created across the public API.", pinned: true }),
  });
  expect(created.status).toBe(201);
  const createdNote = (await created.json()).data;

  const detail = await request(`/api/notes/${createdNote.id}`);
  expect(detail.status).toBe(200);
  expect((await detail.json()).data.title).toBe("Seam journey note");

  const updated = await request(`/api/notes/${createdNote.id}`, {
    method: "PATCH",
    body: JSON.stringify({ title: "Seam journey complete", pinned: false, updatedAt: createdNote.updatedAt }),
  });
  expect(updated.status).toBe(200);
  expect((await updated.json()).data).toMatchObject({ title: "Seam journey complete", pinned: false });

  const deleted = await request(`/api/notes/${createdNote.id}`, { method: "DELETE" });
  expect(deleted.status).toBe(204);
  expect((await request(`/api/notes/${createdNote.id}`)).status).toBe(404);
});

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value) throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}

export function request(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers },
  });
}
