import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { commentSchema, createCommentSchema, listCommentsQuerySchema } from "../comments/schema.js";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { personSchema, projectParamsSchema, projectSchema } from "../projects/schema.js";
import { comments, people, projects, tasks } from "../seed/work-fixture.js";
import { createTaskSchema, listTasksQuerySchema, taskParamsSchema, taskSchema, updateTaskStatusSchema } from "../tasks/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const Project = registry.register("Project", projectSchema);
const Person = registry.register("Person", personSchema);
const Task = registry.register("Task", taskSchema);
const Comment = registry.register("Comment", commentSchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const ProjectEnvelope = registry.register("ProjectEnvelope", z.object({ data: Project }).strict());
const ProjectCollectionEnvelope = registry.register("ProjectCollectionEnvelope", z.object({ data: z.array(Project) }).strict());
const PeopleEnvelope = registry.register("PeopleEnvelope", z.object({ data: z.array(Person) }).strict());
const TaskEnvelope = registry.register("TaskEnvelope", z.object({ data: Task }).strict());
const TaskCollectionEnvelope = registry.register("TaskCollectionEnvelope", z.object({ data: z.array(Task), pageInfo: PageInfo }).strict());
const CommentEnvelope = registry.register("CommentEnvelope", z.object({ data: Comment }).strict());
const CommentCollectionEnvelope = registry.register("CommentCollectionEnvelope", z.object({ data: z.array(Comment), pageInfo: PageInfo }).strict());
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

registry.registerPath({ method: "get", path: "/api/projects", summary: "List projects", responses: { 200: response(ProjectCollectionEnvelope, "All projects.", { data: projects }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/projects/{id}", summary: "Get a project", request: { params: projectParamsSchema }, responses: { 200: response(ProjectEnvelope, "The requested project.", { data: projects[0] }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The project does not exist.", { error: { code: "PROJECT_NOT_FOUND", message: "Project not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/people", summary: "List assignees", responses: { 200: response(PeopleEnvelope, "Lightweight assignee records.", { data: people }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/tasks", summary: "List tasks", request: { query: listTasksQuerySchema }, responses: { 200: response(TaskCollectionEnvelope, "A filtered page of tasks.", { data: tasks.slice(0, 12), pageInfo: { page: 1, pageSize: 12, total: 28, hasNext: true } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/tasks", summary: "Create a task", request: { body: { content: { "application/json": { schema: createTaskSchema } } } }, responses: { 201: response(TaskEnvelope, "The created task.", { data: tasks[0] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The project or assignee does not exist.", notFoundExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/tasks/{id}", summary: "Get a task", request: { params: taskParamsSchema }, responses: { 200: response(TaskEnvelope, "The requested task.", { data: tasks[0] }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The task does not exist.", { error: { code: "TASK_NOT_FOUND", message: "Task not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "patch", path: "/api/tasks/{id}/status", summary: "Move a task", request: { params: taskParamsSchema, body: { content: { "application/json": { schema: updateTaskStatusSchema } } } }, responses: { 200: response(TaskEnvelope, "The moved task.", { data: tasks[1] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The task does not exist.", notFoundExample), 409: response(ErrorEnvelope, "The status token is stale.", { error: { code: "TASK_CONFLICT", message: "This task changed after you opened it. Load the current task and try again.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/comments", summary: "List task comments", request: { query: listCommentsQuerySchema }, responses: { 200: response(CommentCollectionEnvelope, "A task comment timeline.", { data: comments, pageInfo: { page: 1, pageSize: 20, total: 15, hasNext: false } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/comments", summary: "Add a task comment", request: { body: { content: { "application/json": { schema: createCommentSchema } } } }, responses: { 201: response(CommentEnvelope, "The created comment.", { data: comments[0] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The task or author does not exist.", notFoundExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });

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
    title: "Daymark projects API",
    version: "1.0.0",
    description: "Versionless projects, tasks, assignees, and comments interface.",
  },
});
