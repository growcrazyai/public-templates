import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import { availabilityExceptionSchema, availabilityRuleSchema, replaceAvailabilitySchema, slotSchema, slotsQuerySchema } from "../availability/schema.js";
import { bookingParamsSchema, bookingSchema, createBookingSchema, dueRemindersQuerySchema, listBookingsQuerySchema, updateBookingStatusSchema } from "../bookings/schema.js";
import { bookingServiceSchema, serviceParamsSchema } from "../services/schema.js";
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
const BookingService = registry.register("BookingService", bookingServiceSchema);
const Booking = registry.register("Booking", bookingSchema);
const Slot = registry.register("Slot", slotSchema);
const ServiceCollectionEnvelope = registry.register("ServiceCollectionEnvelope", z.object({ data: z.array(BookingService) }).strict());
const ServiceEnvelope = registry.register("ServiceEnvelope", z.object({ data: BookingService }).strict());
const BookingEnvelope = registry.register("BookingEnvelope", z.object({ data: Booking }).strict());
const BookingCollectionEnvelope = registry.register("BookingCollectionEnvelope", z.object({ data: z.array(Booking), pageInfo: PageInfo }).strict());
const ReminderCollectionEnvelope = registry.register("ReminderCollectionEnvelope", z.object({ data: z.array(Booking) }).strict());
const SlotCollectionEnvelope = registry.register("SlotCollectionEnvelope", z.object({ data: z.array(Slot) }).strict());
const AvailabilityEnvelope = registry.register("AvailabilityEnvelope", z.object({ data: z.object({ rules: z.array(availabilityRuleSchema), exceptions: z.array(availabilityExceptionSchema) }).strict() }).strict());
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
const serviceExample = { id: "69a000000000000000000001", slug: "planning-consultation", name: "Planning consultation", description: "A focused session to turn priorities into a working calendar.", durationMinutes: 45, bufferMinutes: 15, timezone: "UTC", active: true };
const bookingExample = { id: "69d000000000000000000001", serviceId: serviceExample.id, serviceSlug: serviceExample.slug, serviceName: serviceExample.name, customerName: "Ravi Menon", customerEmail: "ravi@example.test", notes: "Bring the current planning notes.", status: "pending", startAt: "2026-09-07T10:00:00.000Z", endAt: "2026-09-07T10:45:00.000Z", reminderDueAt: "2026-09-06T10:00:00.000Z", createdAt: "2026-09-01T08:00:00.000Z", updatedAt: "2026-09-01T08:00:00.000Z" };
const availabilityExample = { rules: [{ id: "69b000000000000000000001", dayOfWeek: 1, startTime: "09:00", endTime: "17:00", enabled: true }], exceptions: [{ id: "69c000000000000000000002", date: "2026-09-11", closed: true }] };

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

registry.registerPath({ method: "get", path: "/api/services", summary: "List booking services", responses: { 200: response(ServiceCollectionEnvelope, "Active booking services.", { data: [serviceExample] }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/services/{slug}", summary: "Get a booking service", request: { params: serviceParamsSchema }, responses: { 200: response(ServiceEnvelope, "The requested service.", { data: serviceExample }), 400: response(ErrorEnvelope, "The slug is invalid.", validationExample), 404: response(ErrorEnvelope, "The service does not exist.", { error: { code: "SERVICE_NOT_FOUND", message: "Booking service not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/availability", summary: "Get weekly availability and exceptions", responses: { 200: response(AvailabilityEnvelope, "Current availability settings.", { data: availabilityExample }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "put", path: "/api/availability", summary: "Replace availability settings", request: { body: { content: { "application/json": { schema: replaceAvailabilitySchema } } } }, responses: { 200: response(AvailabilityEnvelope, "Updated availability settings.", { data: availabilityExample }), 400: response(ErrorEnvelope, "The settings are invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/availability/slots", summary: "Compute open slots", request: { query: slotsQuerySchema }, responses: { 200: response(SlotCollectionEnvelope, "Available slots for one service and day.", { data: [{ startAt: "2026-09-14T09:00:00.000Z", endAt: "2026-09-14T09:45:00.000Z" }] }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 404: response(ErrorEnvelope, "The service does not exist.", { error: { code: "SERVICE_NOT_FOUND", message: "Booking service not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/bookings", summary: "List bookings", request: { query: listBookingsQuerySchema }, responses: { 200: response(BookingCollectionEnvelope, "A page of bookings.", { data: [bookingExample], pageInfo: { page: 1, pageSize: 10, total: 14, hasNext: true } }), 400: response(ErrorEnvelope, "The query is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "post", path: "/api/bookings", summary: "Book an available slot", request: { body: { content: { "application/json": { schema: createBookingSchema } } } }, responses: { 201: response(BookingEnvelope, "The pending booking.", { data: bookingExample }), 400: response(ErrorEnvelope, "The details are invalid.", validationExample), 404: response(ErrorEnvelope, "The service does not exist.", { error: { code: "SERVICE_NOT_FOUND", message: "Booking service not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 409: response(ErrorEnvelope, "The slot is no longer available.", { error: { code: "SLOT_UNAVAILABLE", message: "That time was just booked. Choose another available slot.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/bookings/due-reminders", summary: "List due reminder work", request: { query: dueRemindersQuerySchema }, responses: { 200: response(ReminderCollectionEnvelope, "Confirmed bookings whose reminder is due.", { data: [bookingExample] }), 400: response(ErrorEnvelope, "The instant is invalid.", validationExample), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "get", path: "/api/bookings/{id}", summary: "Get a booking", request: { params: bookingParamsSchema }, responses: { 200: response(BookingEnvelope, "The requested booking.", { data: bookingExample }), 400: response(ErrorEnvelope, "The identifier is invalid.", validationExample), 404: response(ErrorEnvelope, "The booking does not exist.", { error: { code: "BOOKING_NOT_FOUND", message: "Booking not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });
registry.registerPath({ method: "patch", path: "/api/bookings/{id}/status", summary: "Change booking status", request: { params: bookingParamsSchema, body: { content: { "application/json": { schema: updateBookingStatusSchema } } } }, responses: { 200: response(BookingEnvelope, "The updated booking.", { data: { ...bookingExample, status: "confirmed" } }), 400: response(ErrorEnvelope, "The status input is invalid.", validationExample), 404: response(ErrorEnvelope, "The booking does not exist.", { error: { code: "BOOKING_NOT_FOUND", message: "Booking not found.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 409: response(ErrorEnvelope, "The status or update token conflicts.", { error: { code: "BOOKING_CONFLICT", message: "This booking changed after you opened it. Load the current status and try again.", requestId: "01J6N4Q0XK0P6H0Q7K4C1J6A9M" } }), 500: response(ErrorEnvelope, "The request failed internally.", internalExample) } });

export const openApiDocument = new OpenApiGeneratorV31(registry.definitions).generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Booking scheduling API",
    version: "1.0.0",
    description: "Versionless notes, availability, booking, reminder, and operational health interface.",
  },
});
