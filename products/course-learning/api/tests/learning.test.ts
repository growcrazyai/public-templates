import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createMemoryCourseRepository, createMemoryLearningState } from "../src/courses/repository.js";
import { createMemoryEnrollmentRepository } from "../src/enrollments/repository.js";
import { createMemoryProgressRepository } from "../src/progress/repository.js";
import { courses, enrollments, learners, learningFixture } from "../src/seed/learning-fixture.js";
import { createMemoryNoteRepository } from "../src/notes/repository.js";
import { notesFixture } from "../src/seed/notes-fixture.js";

function app() { const state = createMemoryLearningState(learningFixture); return createApp({ notes: createMemoryNoteRepository(notesFixture), courses: createMemoryCourseRepository(state), enrollments: createMemoryEnrollmentRepository(state), progress: createMemoryProgressRepository(state) }); }

describe("learning HTTP interface", () => {
  it("seeds three substantial courses and three learners at varied progress", async () => {
    const application = app();
    expect((await request(application).get("/api/courses")).body.data).toHaveLength(3);
    expect((await request(application).get("/api/learners")).body.data).toHaveLength(3);
    const flagship = courses.find((course) => course.slug === "facilitate-decision-ready-meetings")!;
    expect(flagship.modules).toHaveLength(4);
    expect(flagship.modules.flatMap((module) => module.lessons)).toHaveLength(16);
    expect(flagship.modules.flatMap((module) => module.lessons).every((lesson) => lesson.body.length > 180)).toBe(true);
    const progress = (await request(application).get(`/api/progress?learnerId=${learners[0]!.id}`)).body.data;
    expect(progress.some((item: { percent: number }) => item.percent > 0 && item.percent < 100)).toBe(true);
    expect((await request(application).get(`/api/progress?learnerId=${learners[2]!.id}`)).body.data.some((item: { percent: number }) => item.percent === 100)).toBe(true);
  });

  it("enrolls once and rejects a duplicate with the exact conflict envelope", async () => {
    const application = app(); const course = courses[1]!; const learner = learners[0]!;
    const created = await request(application).post("/api/enrollments").send({ courseId: course.id, learnerId: learner.id });
    expect(created.status).toBe(201); expect(created.body.data).toMatchObject({ courseId: course.id, learnerId: learner.id });
    const duplicate = await request(application).post("/api/enrollments").set("x-request-id", "req-duplicate-enrollment").send({ courseId: course.id, learnerId: learner.id });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ error: { code: "ALREADY_ENROLLED", message: "This learner is already enrolled in the course.", requestId: "req-duplicate-enrollment" } });
  });

  it("completes a lesson idempotently and returns computed course progress", async () => {
    const application = app(); const enrollment = enrollments[0]!; const lessonId = courses[0]!.modules[0]!.lessons[3]!.id;
    const first = await request(application).post("/api/progress/complete").send({ enrollmentId: enrollment.id, lessonId });
    const repeated = await request(application).post("/api/progress/complete").send({ enrollmentId: enrollment.id, lessonId });
    expect(first.status).toBe(200); expect(repeated.status).toBe(200);
    expect(repeated.body.data.completedLessonIds.filter((id: string) => id === lessonId)).toHaveLength(1);
    expect(repeated.body.data.completedCount).toBe(first.body.data.completedCount);
  });

  it("publishes edits to a module and lesson through the author route", async () => {
    const application = app(); const course = courses[0]!;
    const modules = structuredClone(course.modules); modules[0]!.lessons[0]!.title = "Frame the decision before the invitation";
    const updated = await request(application).patch(`/api/courses/${course.id}/content`).send({ title: course.title, summary: course.summary, modules, updatedAt: course.updatedAt });
    expect(updated.status).toBe(200);
    expect(updated.body.data.modules[0].lessons[0].title).toBe("Frame the decision before the invitation");
    expect((await request(application).get(`/api/courses/${course.slug}`)).body.data.modules[0].lessons[0].title).toBe("Frame the decision before the invitation");
  });
});
