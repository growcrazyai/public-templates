import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { activitySchema, createActivitySchema, listActivitiesQuerySchema } from "../activities/schema.js";
import { companyParamsSchema, companySchema, listCompaniesQuerySchema } from "../companies/schema.js";
import { contactParamsSchema, contactSchema, listContactsQuerySchema } from "../contacts/schema.js";
import { changeDealStageSchema, dealParamsSchema, dealSchema, listDealsQuerySchema } from "../deals/schema.js";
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
const Activity = registry.register("Activity", activitySchema);
const Company = registry.register("Company", companySchema);
const Contact = registry.register("Contact", contactSchema);
const Deal = registry.register("Deal", dealSchema);
const ActivityCollectionEnvelope = registry.register("ActivityCollectionEnvelope", z.object({ data: z.array(Activity), pageInfo: PageInfo }).strict());
const ActivityEnvelope = registry.register("ActivityEnvelope", z.object({ data: Activity }).strict());
const CompanyEnvelope = registry.register("CompanyEnvelope", z.object({ data: Company }).strict());
const CompanyCollectionEnvelope = registry.register("CompanyCollectionEnvelope", z.object({ data: z.array(Company), pageInfo: PageInfo }).strict());
const ContactEnvelope = registry.register("ContactEnvelope", z.object({ data: Contact }).strict());
const ContactCollectionEnvelope = registry.register("ContactCollectionEnvelope", z.object({ data: z.array(Contact), pageInfo: PageInfo }).strict());
const DealEnvelope = registry.register("DealEnvelope", z.object({ data: Deal }).strict());
const DealCollectionEnvelope = registry.register("DealCollectionEnvelope", z.object({ data: z.array(Deal), pageInfo: PageInfo }).strict());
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
const companyExample = { id: "67e000000000000000000001", name: "Harbor & Pine", domain: "harborpine.test", industry: "Retail", employeeCount: 84, city: "Mumbai", createdAt: "2026-05-04T09:00:00.000Z", updatedAt: "2026-08-01T09:00:00.000Z" };
const contactExample = { id: "67f000000000000000000001", name: "Asha Mehta", email: "asha.mehta@harborpine.test", title: "Operations Director", phone: "+91 80 5555 1100", companyId: companyExample.id, companyName: companyExample.name, ownerName: "Morgan Lee", createdAt: "2026-05-03T09:00:00.000Z", updatedAt: "2026-08-01T09:00:00.000Z" };
const dealExample = { id: "68a000000000000000000001", name: "Store operations rollout", companyId: companyExample.id, companyName: companyExample.name, contactId: contactExample.id, contactName: contactExample.name, ownerName: "Avery Stone", stage: "lead", value: 18000, expectedClose: "2026-09-08", createdAt: "2026-05-08T09:00:00.000Z", updatedAt: "2026-08-01T09:00:00.000Z" };
const activityExample = { id: "68b000000000000000000001", recordType: "deal", recordId: dealExample.id, kind: "call", summary: "Reviewed Store operations rollout priorities and confirmed the next conversation.", actorName: "Avery Stone", occurredAt: "2026-06-02T10:00:00.000Z" };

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

registry.registerPath({ method: "get", path: "/api/companies", summary: "List companies", request: { query: listCompaniesQuerySchema }, responses: { 200: response(CompanyCollectionEnvelope, "A page of companies.", { data: [companyExample], pageInfo: { page: 1, pageSize: 10, total: 10, hasNext: false } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/companies/{id}", summary: "Get a company", request: { params: companyParamsSchema }, responses: { 200: response(CompanyEnvelope, "The requested company.", { data: companyExample }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The company does not exist.", { error: { code: "COMPANY_NOT_FOUND", message: "Company not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/contacts", summary: "List contacts", request: { query: listContactsQuerySchema }, responses: { 200: response(ContactCollectionEnvelope, "A page of contacts.", { data: [contactExample], pageInfo: { page: 1, pageSize: 10, total: 24, hasNext: true } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/contacts/{id}", summary: "Get a contact", request: { params: contactParamsSchema }, responses: { 200: response(ContactEnvelope, "The requested contact.", { data: contactExample }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The contact does not exist.", { error: { code: "CONTACT_NOT_FOUND", message: "Contact not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/deals", summary: "List deals", request: { query: listDealsQuerySchema }, responses: { 200: response(DealCollectionEnvelope, "A page of deals.", { data: [dealExample], pageInfo: { page: 1, pageSize: 20, total: 15, hasNext: false } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/deals/{id}", summary: "Get a deal", request: { params: dealParamsSchema }, responses: { 200: response(DealEnvelope, "The requested deal.", { data: dealExample }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The deal does not exist.", { error: { code: "DEAL_NOT_FOUND", message: "Deal not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "patch", path: "/api/deals/{id}/stage", summary: "Progress a deal stage", request: { params: dealParamsSchema, body: { content: { "application/json": { schema: changeDealStageSchema } } } }, responses: { 200: response(DealEnvelope, "The progressed deal.", { data: { ...dealExample, stage: "qualified" } }), 400: response(ErrorEnvelope, "The stage input is invalid.", validationExample), 404: response(ErrorEnvelope, "The deal does not exist.", { error: { code: "DEAL_NOT_FOUND", message: "Deal not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 409: response(ErrorEnvelope, "The stage or update token conflicts.", { error: { code: "DEAL_CONFLICT", message: "This deal changed after you opened it. Load the current stage and try again.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/activities", summary: "List record activities", request: { query: listActivitiesQuerySchema }, responses: { 200: response(ActivityCollectionEnvelope, "A page of activities.", { data: [activityExample], pageInfo: { page: 1, pageSize: 10, total: 40, hasNext: true } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/activities", summary: "Log a record activity", request: { body: { content: { "application/json": { schema: createActivitySchema } } } }, responses: { 201: response(ActivityEnvelope, "The logged call, email, or note.", { data: activityExample }), 400: response(ErrorEnvelope, "The activity input is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "CRM sales API",
    version: "1.0.0",
    description: "Versionless notes, companies, contacts, deals, activities, and operational health interface.",
  },
});
