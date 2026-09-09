import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { z } from "zod";
import {
  jobParamsSchema,
  jobSchema,
  listJobsQuerySchema,
} from "../jobs/schema.js";
import {
  checklistStepSchema,
  completeStepSchema,
  jobChecklistParamsSchema,
  stepParamsSchema,
} from "../checklists/schema.js";
import { captureFieldsSchema, captureSchema } from "../captures/schema.js";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const PageInfo = registry.register(
  "PageInfo",
  z
    .object({
      page: z.number().int(),
      pageSize: z.number().int(),
      total: z.number().int(),
      hasNext: z.boolean(),
    })
    .strict(),
);
const NoteEnvelope = registry.register(
  "NoteEnvelope",
  z.object({ data: Note }).strict(),
);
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
const Job = registry.register("Job", jobSchema);
const ChecklistStep = registry.register("ChecklistStep", checklistStepSchema);
const Capture = registry.register("Capture", captureSchema);
const JobEnvelope = registry.register(
  "JobEnvelope",
  z.object({ data: Job }).strict(),
);
const JobCollectionEnvelope = registry.register(
  "JobCollectionEnvelope",
  z.object({ data: z.array(Job) }).strict(),
);
const ChecklistEnvelope = registry.register(
  "ChecklistEnvelope",
  z.object({ data: z.array(ChecklistStep) }).strict(),
);
const StepEnvelope = registry.register(
  "ChecklistStepEnvelope",
  z.object({ data: ChecklistStep }).strict(),
);
const CaptureEnvelope = registry.register(
  "CaptureEnvelope",
  z.object({ data: Capture }).strict(),
);

const response = (
  schema: z.ZodType,
  description: string,
  example: unknown,
) => ({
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
  error: {
    code: "NOTE_NOT_FOUND",
    message: "Note not found.",
    requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
  },
};
const conflictExample = {
  error: {
    code: "NOTE_CONFLICT",
    message:
      "This note changed after you opened it. Review the latest version and try again.",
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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

const jobExample = {
  id: "67a000000000000000000001",
  site: "Riverside pump room",
  address: "14 Mill Lane",
  windowStart: "2026-09-03T08:00:00.000Z",
  windowEnd: "2026-09-03T10:00:00.000Z",
  status: "in-progress",
  assigneeId: "67c000000000000000000001",
  assigneeName: "Mara Singh",
  updatedAt: "2026-09-03T08:20:00.000Z",
};
const stepExample = {
  id: "67b0101".padEnd(24, "0"),
  jobId: jobExample.id,
  position: 1,
  title: "Confirm safe access",
  kind: "check",
  value: null,
  completedAt: null,
  completedBy: null,
  syncState: "synced",
};
const captureExample = {
  id: "67d000000000000000000001",
  jobId: jobExample.id,
  stepId: "67b0103".padEnd(24, "0"),
  userId: jobExample.assigneeId,
  note: "Plate is clear and matches the work order.",
  photo: {
    fileName: "equipment-plate.jpg",
    mimeType: "image/jpeg",
    size: 842311,
  },
  createdAt: "2026-09-03T08:46:00.000Z",
};

registry.registerPath({
  method: "get",
  path: "/api/jobs",
  summary: "List field jobs",
  request: { query: listJobsQuerySchema },
  responses: {
    200: response(JobCollectionEnvelope, "Scheduled jobs.", {
      data: [jobExample],
    }),
    400: response(ErrorEnvelope, "The scope is invalid.", validationExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/jobs/{id}",
  summary: "Get a field job",
  request: { params: jobParamsSchema },
  responses: {
    200: response(JobEnvelope, "The requested job.", { data: jobExample }),
    404: response(ErrorEnvelope, "The job does not exist.", {
      error: {
        code: "JOB_NOT_FOUND",
        message: "Job not found.",
        requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
      },
    }),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "get",
  path: "/api/jobs/{jobId}/checklist",
  summary: "Get an ordered job checklist",
  request: { params: jobChecklistParamsSchema },
  responses: {
    200: response(ChecklistEnvelope, "The ordered checklist.", {
      data: [stepExample],
    }),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "patch",
  path: "/api/checklists/{stepId}",
  summary: "Complete or reopen a checklist step",
  request: {
    params: stepParamsSchema,
    body: { content: { "application/json": { schema: completeStepSchema } } },
  },
  responses: {
    200: response(StepEnvelope, "The synchronized step.", {
      data: {
        ...stepExample,
        completedAt: "2026-09-03T12:00:00.000Z",
        completedBy: jobExample.assigneeId,
      },
    }),
    404: response(ErrorEnvelope, "The step does not exist.", {
      error: {
        code: "STEP_NOT_FOUND",
        message: "Checklist step not found.",
        requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
      },
    }),
    409: response(
      ErrorEnvelope,
      "The assignment changed while the update was queued.",
      {
        error: {
          code: "JOB_REASSIGNED",
          message:
            "This job was reassigned while the update was offline. Refresh the job before retrying.",
          requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
        },
      },
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});
registry.registerPath({
  method: "post",
  path: "/api/captures",
  summary: "Attach a photo capture to a checklist step",
  request: {
    body: {
      content: {
        "multipart/form-data": {
          schema: captureFieldsSchema.extend({
            photo: z.string().openapi({ type: "string", format: "binary" }),
          }),
        },
      },
    },
  },
  responses: {
    201: response(CaptureEnvelope, "The stored capture metadata.", {
      data: captureExample,
    }),
    400: response(ErrorEnvelope, "The photo or fields are invalid.", {
      error: {
        code: "PHOTO_INVALID",
        message: "Use one JPEG or PNG photo up to 5 MB.",
        fields: { photo: ["Use one JPEG or PNG photo up to 5 MB."] },
        requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
      },
    }),
    404: response(
      ErrorEnvelope,
      "The checklist step does not exist for this job.",
      {
        error: {
          code: "STEP_NOT_FOUND",
          message: "Checklist step not found.",
          requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M",
        },
      },
    ),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/notes/{id}",
  summary: "Get a note",
  request: { params: noteParamsSchema },
  responses: {
    200: response(NoteEnvelope, "The requested note.", { data: noteExample }),
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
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
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/notes/{id}",
  summary: "Delete a note",
  request: { params: noteParamsSchema },
  responses: {
    204: { description: "The note was deleted." },
    400: response(
      ErrorEnvelope,
      "The note identifier is invalid.",
      validationExample,
    ),
    404: response(ErrorEnvelope, "The note does not exist.", notFoundExample),
    500: response(
      ErrorEnvelope,
      "The request failed internally.",
      internalExample,
    ),
  },
});

export const openApiDocument = new OpenApiGeneratorV31(
  registry.definitions,
).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Fieldmark operations API",
    version: "1.0.0",
    description:
      "Versionless jobs, ordered checklists, photo captures, and operational health interface.",
  },
});
