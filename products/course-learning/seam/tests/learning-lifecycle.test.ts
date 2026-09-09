import { expect, test } from "vitest";
const baseUrl = requiredApiUrl();

test("a learner enrolls, meets the duplicate guard, completes a lesson, and sees progress over the wire", async () => {
  const [coursesResponse, learnersResponse] = await Promise.all([api("/api/courses"), api("/api/learners")]);
  expect(coursesResponse.status).toBe(200); expect(learnersResponse.status).toBe(200);
  const courses = (await coursesResponse.json()).data; const learners = (await learnersResponse.json()).data;
  expect(courses).toHaveLength(3); expect(learners).toHaveLength(3);
  const course = courses[1]; const learner = learners[0]; const lessons = course.modules.flatMap((module: { lessons: unknown[] }) => module.lessons);
  expect(lessons.length).toBeGreaterThan(1);

  const created = await api("/api/enrollments", { method: "POST", body: JSON.stringify({ courseId: course.id, learnerId: learner.id }) });
  expect(created.status).toBe(201); const enrollment = (await created.json()).data;
  const duplicate = await api("/api/enrollments", { method: "POST", headers: { "x-request-id": "req-seam-enrollment" }, body: JSON.stringify({ courseId: course.id, learnerId: learner.id }) });
  expect(duplicate.status).toBe(409);
  expect(await duplicate.json()).toEqual({ error: { code: "ALREADY_ENROLLED", message: "This learner is already enrolled in the course.", requestId: "req-seam-enrollment" } });

  const completed = await api("/api/progress/complete", { method: "POST", body: JSON.stringify({ enrollmentId: enrollment.id, lessonId: lessons[0].id }) });
  expect(completed.status).toBe(200); const progress = (await completed.json()).data;
  expect(progress).toMatchObject({ enrollmentId: enrollment.id, completedCount: 1, totalLessons: lessons.length });
  expect(progress.completedLessonIds).toEqual([lessons[0].id]);
  const refreshed = await api(`/api/progress?learnerId=${learner.id}&courseId=${course.id}`);
  expect((await refreshed.json()).data).toEqual([progress]);
});

function requiredApiUrl() { const value = process.env.SEAM_API_URL; if (!value) throw new Error("SEAM_API_URL must point to the API started by gate-seams"); return value; }
function api(path: string, init: RequestInit = {}) { return fetch(new URL(path, baseUrl), { ...init, headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}), ...init.headers } }); }
