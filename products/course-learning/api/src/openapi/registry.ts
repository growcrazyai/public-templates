import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { courseIdParamsSchema, courseSchema, courseSlugParamsSchema, learnerSchema, updateCourseSchema } from "../courses/schema.js";
import { createEnrollmentSchema, enrollmentSchema, listEnrollmentsQuerySchema } from "../enrollments/schema.js";
import { completeLessonSchema, courseProgressSchema, listProgressQuerySchema } from "../progress/schema.js";
import { courses, enrollments, learners, progressRecords } from "../seed/learning-fixture.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const ErrorEnvelope = registry.register(
  "ErrorEnvelope",
  z
    .object({
      error: z
        .object({
          code: z.string(),
          message: z.string(),
          fields: z.record(z.string(), z.array(z.string())).optional(),
          requestId: z.string(),
        })
        .strict(),
    })
    .strict(),
);

const response = (schema: z.ZodType, description: string, example: unknown) => ({
  description,
  content: { "application/json": { schema, example } },
});
const validationExample = {
  error: {
    code: "VALIDATION_ERROR",
    message: "Check the highlighted fields.",
    fields: { title: ["Enter a title"] },
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const notFoundExample = {
  error: { code: "NOTE_NOT_FOUND", message: "Note not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message: "This note changed after you opened it. Review the latest version and try again.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const internalExample = {
  error: {
    code: "INTERNAL_ERROR",
    message: "The request could not be completed.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const noteExample = {
  id: "65a000000000000000000001",
  title: "Release checklist",
  body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
  pinned: true,
  createdAt: "2026-08-31T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};

registry.registerPath({
  method: "get",
  path: "/api/notes",
  summary: "List notes",
  request: { query: listNotesQuerySchema },
  responses: {
    200: response(NoteCollectionEnvelope, "A page of notes.", {
      data: [noteExample],
      pageInfo: { page: 1, pageSize: 10, total: 18, hasNext: true },
    }),
    400: response(ErrorEnvelope, "The query is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

const Course = registry.register("Course", courseSchema);
const Learner = registry.register("Learner", learnerSchema);
const Enrollment = registry.register("Enrollment", enrollmentSchema);
const CourseProgress = registry.register("CourseProgress", courseProgressSchema);
const CourseEnvelope = registry.register("CourseEnvelope", z.object({ data: Course }).strict());
const CourseCollectionEnvelope = registry.register("CourseCollectionEnvelope", z.object({ data: z.array(Course) }).strict());
const LearnerCollectionEnvelope = registry.register("LearnerCollectionEnvelope", z.object({ data: z.array(Learner) }).strict());
const EnrollmentEnvelope = registry.register("EnrollmentEnvelope", z.object({ data: Enrollment }).strict());
const EnrollmentCollectionEnvelope = registry.register("EnrollmentCollectionEnvelope", z.object({ data: z.array(Enrollment) }).strict());
const CourseProgressEnvelope = registry.register("CourseProgressEnvelope", z.object({ data: CourseProgress }).strict());
const CourseProgressCollectionEnvelope = registry.register("CourseProgressCollectionEnvelope", z.object({ data: z.array(CourseProgress) }).strict());
const courseExample = courses[0]!; const learnerExample = learners[0]!; const enrollmentExample = enrollments[0]!;
const totalLessons = courseExample.modules.flatMap((item) => item.lessons).length;
const progressExample = { ...progressRecords[0]!, learnerId: enrollmentExample.learnerId, courseId: enrollmentExample.courseId, completedCount: progressRecords[0]!.completedLessonIds.length, totalLessons, percent: Math.round(progressRecords[0]!.completedLessonIds.length / totalLessons * 100) };
const courseMissing = { error: { code: "COURSE_NOT_FOUND", message: "Course not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } };
const enrollmentConflict = { error: { code: "ALREADY_ENROLLED", message: "This learner is already enrolled in the course.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } };
const courseConflict = { error: { code: "COURSE_CONFLICT", message: "This course changed after you opened it. Load the latest course and try again.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } };

registry.registerPath({ method: "get", path: "/api/courses", summary: "List published courses", responses: { 200: response(CourseCollectionEnvelope, "The course catalog.", { data: courses }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/courses/{slug}", summary: "Get a course syllabus", request: { params: courseSlugParamsSchema }, responses: { 200: response(CourseEnvelope, "The requested course.", { data: courseExample }), 400: response(ErrorEnvelope, "The slug is invalid.", validationExample), 404: response(ErrorEnvelope, "The course does not exist.", courseMissing), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "patch", path: "/api/courses/{id}/content", summary: "Update a course and syllabus", request: { params: courseIdParamsSchema, body: { content: { "application/json": { schema: updateCourseSchema } } } }, responses: { 200: response(CourseEnvelope, "The updated course.", { data: courseExample }), 400: response(ErrorEnvelope, "The course input is invalid.", validationExample), 404: response(ErrorEnvelope, "The course does not exist.", courseMissing), 409: response(ErrorEnvelope, "The course token is stale.", courseConflict), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/learners", summary: "List learners", responses: { 200: response(LearnerCollectionEnvelope, "The learners.", { data: learners }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/enrollments", summary: "List learner enrollments", request: { query: listEnrollmentsQuerySchema }, responses: { 200: response(EnrollmentCollectionEnvelope, "The learner enrollments.", { data: enrollments }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/enrollments", summary: "Enroll in a course", request: { body: { content: { "application/json": { schema: createEnrollmentSchema } } } }, responses: { 201: response(EnrollmentEnvelope, "The created enrollment.", { data: enrollmentExample }), 400: response(ErrorEnvelope, "The enrollment is invalid.", validationExample), 404: response(ErrorEnvelope, "The course or learner does not exist.", courseMissing), 409: response(ErrorEnvelope, "The learner is already enrolled.", enrollmentConflict), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/progress", summary: "List computed course progress", request: { query: listProgressQuerySchema }, responses: { 200: response(CourseProgressCollectionEnvelope, "Computed progress for matching enrollments.", { data: [progressExample] }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/progress/complete", summary: "Mark one lesson complete", request: { body: { content: { "application/json": { schema: completeLessonSchema } } } }, responses: { 200: response(CourseProgressEnvelope, "The updated course progress.", { data: progressExample }), 400: response(ErrorEnvelope, "The completion input is invalid.", validationExample), 404: response(ErrorEnvelope, "The enrollment or lesson does not exist.", courseMissing), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });

registry.registerPath({
  method: "post",
  path: "/api/notes",
  summary: "Create a note",
  request: {
    body: { content: { "application/json": { schema: createNoteSchema } } },
  },
  responses: {
    201: response(NoteEnvelope, "The created note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/notes/{id}",
  summary: "Update a note",
  request: {
    params: noteParamsSchema,
    body: { content: { "application/json": { schema: updateNoteSchema } } },
  },
  responses: {
    200: response(NoteEnvelope, "The updated note.", { data: noteExample }),
    400: response(ErrorEnvelope, "The input is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    409: response(ErrorEnvelope, "The update token is stale.", conflictExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(ErrorEnvelope, "The note identifier is invalid.", validationExample),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(ErrorEnvelope, "The request failed internally.", internalExample),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Course learning exemplar API",
    version: "1.0.0",
    description: "Versionless notes and course-learning interface with enrollment and progress.",
  },
});
