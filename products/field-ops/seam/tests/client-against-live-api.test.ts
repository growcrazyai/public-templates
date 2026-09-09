import { expect, test } from "vitest";

test("the mobile wire client completes the seeded resource cycle", async () => {
  const client = new MobileContractClient(requiredApiUrl());
  const seeded = await client.list({ page: 1, q: "", sort: "updated-desc" });
  expect(seeded.pageInfo).toMatchObject({
    page: 1,
    pageSize: 10,
    total: 18,
    hasNext: true,
  });
  expect(seeded.data).toHaveLength(10);

  const filtered = await client.list({
    page: 1,
    q: "Release",
    sort: "title-asc",
  });
  expect(filtered.pageInfo).toMatchObject({ total: 1, hasNext: false });

  const created = await client.create({
    title: "Pocket seam note",
    body: "Created from the mobile contract boundary.",
    pinned: true,
  });
  expect((await client.detail(created.id)).title).toBe("Pocket seam note");

  const updated = await client.update(created.id, {
    title: "Pocket seam complete",
    pinned: false,
    updatedAt: created.updatedAt,
  });
  expect(updated).toMatchObject({
    title: "Pocket seam complete",
    pinned: false,
  });

  await client.delete(created.id);
  await expect(client.detail(created.id)).rejects.toMatchObject({
    status: 404,
    code: "NOTE_NOT_FOUND",
  });
});

class MobileContractClient {
  constructor(private readonly baseUrl: string) {}

  list(query: { page: number; q: string; sort: string }) {
    return this.request<{ data: Note[]; pageInfo: PageInfo }>(
      `/api/notes?${new URLSearchParams({ ...query, page: String(query.page) })}`,
    );
  }

  async detail(id: string) {
    return (await this.request<{ data: Note }>(`/api/notes/${id}`)).data;
  }

  async create(input: Pick<Note, "title" | "body" | "pinned">) {
    return (
      await this.request<{ data: Note }>("/api/notes", {
        method: "POST",
        body: JSON.stringify(input),
      })
    ).data;
  }

  async update(
    id: string,
    input: Partial<Pick<Note, "title" | "body" | "pinned">> & {
      updatedAt: string;
    },
  ) {
    return (
      await this.request<{ data: Note }>(`/api/notes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      })
    ).data;
  }

  async delete(id: string) {
    await this.request<void>(`/api/notes/${id}`, { method: "DELETE" });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(new URL(path, this.baseUrl), {
      ...init,
      headers: {
        accept: "application/json",
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      const body = await response.json();
      throw { status: response.status, ...(body as { error: object }).error };
    }
    return response.status === 204
      ? (undefined as T)
      : ((await response.json()) as T);
  }
}

type Note = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};
type PageInfo = {
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
};

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}
