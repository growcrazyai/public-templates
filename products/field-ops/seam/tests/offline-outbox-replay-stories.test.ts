import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("queued checklist updates replay in order and recover from reassignment", async () => {
  const jobs = await okJson("/api/jobs?scope=all");
  expect(jobs.data).toHaveLength(6);
  const job = jobs.data[0];
  const checklist = await okJson(`/api/jobs/${job.id}/checklist`);
  expect(checklist.data).toHaveLength(5);

  const queued = checklist.data
    .slice(0, 2)
    .map((step: { id: string }, index: number) => ({
      step,
      payload: {
        completed: true,
        value: index === 1 ? "4.9 bar" : null,
        assigneeId: job.assigneeId,
        queuedAt: `2026-09-03T11:4${index}:00.000Z`,
      },
    }));
  for (const entry of queued) {
    const replayed = await okJson(`/api/checklists/${entry.step.id}`, {
      method: "PATCH",
      body: JSON.stringify(entry.payload),
    });
    expect(replayed.data).toMatchObject({
      completedBy: job.assigneeId,
      syncState: "synced",
      value: entry.payload.value,
    });
  }

  const conflictedStep = checklist.data[2];
  const conflict = await fetchJson(`/api/checklists/${conflictedStep.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      completed: true,
      value: null,
      assigneeId: "67c000000000000000000002",
      queuedAt: "2026-09-03T11:42:00.000Z",
    }),
  });
  expect(conflict.response.status).toBe(409);
  expect(conflict.body.error).toMatchObject({ code: "JOB_REASSIGNED" });

  const recovered = await okJson(`/api/checklists/${conflictedStep.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      completed: true,
      value: null,
      assigneeId: job.assigneeId,
      queuedAt: "2026-09-03T11:43:00.000Z",
    }),
  });
  expect(recovered.data.syncState).toBe("synced");
});

test("capture upload rejects the wrong media type and stores JPEG metadata", async () => {
  const job = (await okJson("/api/jobs?scope=today")).data[0];
  const step = (await okJson(`/api/jobs/${job.id}/checklist`)).data.find(
    (item: { kind: string }) => item.kind === "photo-slot",
  );
  const fields = {
    jobId: job.id,
    stepId: step.id,
    userId: job.assigneeId,
    note: "Plate remains legible.",
  };

  const invalid = new FormData();
  for (const [key, value] of Object.entries(fields)) invalid.append(key, value);
  invalid.append(
    "photo",
    new Blob(["not an image"], { type: "text/plain" }),
    "plate.txt",
  );
  const rejected = await fetchJson("/api/captures", {
    method: "POST",
    body: invalid,
  });
  expect(rejected.response.status).toBe(400);
  expect(rejected.body.error.code).toBe("PHOTO_INVALID");

  const valid = new FormData();
  for (const [key, value] of Object.entries(fields)) valid.append(key, value);
  valid.append(
    "photo",
    new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], {
      type: "image/jpeg",
    }),
    "plate.jpg",
  );
  const stored = await okJson("/api/captures", { method: "POST", body: valid });
  expect(stored.data).toMatchObject({
    ...fields,
    photo: { fileName: "plate.jpg", mimeType: "image/jpeg", size: 4 },
  });
});

async function okJson(path: string, init: RequestInit = {}) {
  const result = await fetchJson(path, init);
  expect(result.response.status).toBeLessThan(400);
  return result.body;
}

async function fetchJson(path: string, init: RequestInit = {}) {
  const response = await fetch(new URL(path, baseUrl), {
    ...init,
    headers: {
      accept: "application/json",
      ...(typeof init.body === "string"
        ? { "content-type": "application/json" }
        : {}),
    },
    signal: AbortSignal.timeout(5_000),
  });
  return { response, body: await response.json() };
}

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}
