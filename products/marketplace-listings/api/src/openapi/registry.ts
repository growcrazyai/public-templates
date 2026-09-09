import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { createEnquirySchema, enquiryParamsSchema, enquirySchema, listEnquiriesQuerySchema, updateOfferStatusSchema } from "../enquiries/schema.js";
import { listingParamsSchema, listingSchema, listListingsQuerySchema, updateListingSchema } from "../listings/schema.js";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { enquiries, listings, sellers } from "../seed/marketplace-fixture.js";
import { sellerParamsSchema, sellerSchema } from "../sellers/schema.js";
import { z } from "zod";

const registry = new OpenAPIRegistry();

const Note = registry.register("Note", noteSchema);
const Seller = registry.register("Seller", sellerSchema);
const Listing = registry.register("Listing", listingSchema);
const Enquiry = registry.register("Enquiry", enquirySchema);
const PageInfo = registry.register(
  "PageInfo",
  z.object({ page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), hasNext: z.boolean() }).strict(),
);
const NoteEnvelope = registry.register("NoteEnvelope", z.object({ data: Note }).strict());
const NoteCollectionEnvelope = registry.register(
  "NoteCollectionEnvelope",
  z.object({ data: z.array(Note), pageInfo: PageInfo }).strict(),
);
const SellerEnvelope = registry.register("SellerEnvelope", z.object({ data: Seller }).strict());
const SellerCollectionEnvelope = registry.register("SellerCollectionEnvelope", z.object({ data: z.array(Seller) }).strict());
const ListingEnvelope = registry.register("ListingEnvelope", z.object({ data: Listing }).strict());
const ListingCollectionEnvelope = registry.register("ListingCollectionEnvelope", z.object({ data: z.array(Listing), pageInfo: PageInfo }).strict());
const EnquiryEnvelope = registry.register("EnquiryEnvelope", z.object({ data: Enquiry }).strict());
const EnquiryCollectionEnvelope = registry.register("EnquiryCollectionEnvelope", z.object({ data: z.array(Enquiry), pageInfo: PageInfo }).strict());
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

registry.registerPath({
  method: "get", path: "/api/sellers", summary: "List sellers",
  responses: { 200: response(SellerCollectionEnvelope, "All seller profiles.", { data: sellers }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "get", path: "/api/sellers/{id}", summary: "Get a seller", request: { params: sellerParamsSchema },
  responses: { 200: response(SellerEnvelope, "The seller profile.", { data: sellers[0] }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The seller does not exist.", { error: { code: "SELLER_NOT_FOUND", message: "Seller not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "get", path: "/api/listings", summary: "Search listings", request: { query: listListingsQuerySchema },
  responses: { 200: response(ListingCollectionEnvelope, "A filtered page of listings.", { data: listings.slice(0, 12), pageInfo: { page: 1, pageSize: 12, total: 30, hasNext: true } }), 400: response(ErrorEnvelope, "The filters are invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "get", path: "/api/listings/{id}", summary: "Get a listing", request: { params: listingParamsSchema },
  responses: { 200: response(ListingEnvelope, "The requested listing.", { data: listings[0] }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The listing does not exist.", { error: { code: "LISTING_NOT_FOUND", message: "Listing not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "patch", path: "/api/listings/{id}", summary: "Update a seller listing",
  request: { params: listingParamsSchema, body: { content: { "application/json": { schema: updateListingSchema } } } },
  responses: { 200: response(ListingEnvelope, "The updated listing.", { data: listings[0] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The listing does not exist.", notFoundExample), 409: response(ErrorEnvelope, "The update token is stale.", { error: { code: "LISTING_CONFLICT", message: "This listing changed after you opened it. Load the current listing and try again.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "get", path: "/api/enquiries", summary: "List seller enquiries", request: { query: listEnquiriesQuerySchema },
  responses: { 200: response(EnquiryCollectionEnvelope, "A page of enquiries and offers.", { data: enquiries.slice(0, 10), pageInfo: { page: 1, pageSize: 10, total: 12, hasNext: true } }), 400: response(ErrorEnvelope, "The filters are invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "post", path: "/api/enquiries", summary: "Send an enquiry or offer", request: { body: { content: { "application/json": { schema: createEnquirySchema } } } },
  responses: { 201: response(EnquiryEnvelope, "The created enquiry.", { data: enquiries[2] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The listing does not exist.", notFoundExample), 409: response(ErrorEnvelope, "The listing is unavailable.", { error: { code: "LISTING_UNAVAILABLE", message: "This listing is not accepting enquiries.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "get", path: "/api/enquiries/{id}", summary: "Get an enquiry", request: { params: enquiryParamsSchema },
  responses: { 200: response(EnquiryEnvelope, "The requested enquiry.", { data: enquiries[0] }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The enquiry does not exist.", notFoundExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
});
registry.registerPath({
  method: "patch", path: "/api/enquiries/{id}/status", summary: "Accept or reject an offer",
  request: { params: enquiryParamsSchema, body: { content: { "application/json": { schema: updateOfferStatusSchema } } } },
  responses: { 200: response(EnquiryEnvelope, "The resolved enquiry.", { data: enquiries[0] }), 400: response(ErrorEnvelope, "The input is invalid.", validationExample), 404: response(ErrorEnvelope, "The enquiry or listing does not exist.", notFoundExample), 409: response(ErrorEnvelope, "The enquiry is stale, resolved, or its listing has sold.", { error: { code: "LISTING_SOLD", message: "This listing has already sold.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) },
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

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Second Shelf marketplace API",
    version: "1.0.0",
    description: "Versionless marketplace discovery, seller inventory, and enquiry interface.",
  },
});
