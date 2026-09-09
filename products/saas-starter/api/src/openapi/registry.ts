import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
} from "@asteasolutions/zod-to-openapi";

import {
  changePasswordSchema,
  emailSchema,
  profileSchema,
  publicSessionSchema,
  registrationSchema,
  resetPasswordSchema,
  sessionParamsSchema,
  signInSchema,
  tokenSchema,
  userSchema,
} from "../auth/schema.js";
import {
  checkoutSchema,
  entitlementParamsSchema,
  invoiceSchema,
  planSchema,
  subscriptionSchema,
  webhookSchema,
} from "../billing/schema.js";

import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  noteSchema,
  updateNoteSchema,
} from "../notes/schema.js";
import {
  createOrganizationSchema,
  invitationSchema,
  inviteSchema,
  organizationMembershipSchema,
  organizationParamsSchema,
  organizationSchema,
} from "../orgs/schema.js";
import { z } from "zod";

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
const User = registry.register("User", userSchema);
const PublicSession = registry.register("PublicSession", publicSessionSchema);
const AuthSessionEnvelope = registry.register(
  "AuthSessionEnvelope",
  z
    .object({ data: z.object({ user: User, session: PublicSession }).strict() })
    .strict(),
);
const UserEnvelope = registry.register(
  "UserEnvelope",
  z.object({ data: User }).strict(),
);
const AcceptedEnvelope = registry.register(
  "AcceptedEnvelope",
  z.object({ data: z.object({ accepted: z.literal(true) }).strict() }).strict(),
);
const BooleanResultEnvelope = registry.register(
  "BooleanResultEnvelope",
  z.object({ data: z.record(z.string(), z.boolean()) }).strict(),
);
const SessionCollectionEnvelope = registry.register(
  "SessionCollectionEnvelope",
  z.object({ data: z.array(PublicSession) }).strict(),
);
const Organization = registry.register("Organization", organizationSchema);
const OrganizationMembership = registry.register(
  "OrganizationMembership",
  organizationMembershipSchema,
);
const OrganizationCollectionEnvelope = registry.register(
  "OrganizationCollectionEnvelope",
  z.object({ data: z.array(OrganizationMembership) }).strict(),
);
const OrganizationMembershipEnvelope = registry.register(
  "OrganizationMembershipEnvelope",
  z.object({ data: OrganizationMembership }).strict(),
);
const Invitation = registry.register("Invitation", invitationSchema);
const InvitationEnvelope = registry.register(
  "InvitationEnvelope",
  z.object({ data: Invitation }).strict(),
);
const ActiveOrganizationEnvelope = registry.register(
  "ActiveOrganizationEnvelope",
  z
    .object({
      data: z.object({ activeOrganizationId: z.string().length(24) }).strict(),
    })
    .strict(),
);
const Plan = registry.register("Plan", planSchema);
const PlanCollectionEnvelope = registry.register(
  "PlanCollectionEnvelope",
  z.object({ data: z.array(Plan) }).strict(),
);
const Subscription = registry.register("Subscription", subscriptionSchema);
const SubscriptionEnvelope = registry.register(
  "SubscriptionEnvelope",
  z.object({ data: Subscription }).strict(),
);
const Invoice = registry.register("Invoice", invoiceSchema);
const InvoiceCollectionEnvelope = registry.register(
  "InvoiceCollectionEnvelope",
  z.object({ data: z.array(Invoice) }).strict(),
);
const EntitlementEnvelope = registry.register(
  "EntitlementEnvelope",
  z
    .object({
      data: z.object({ key: z.string(), allowed: z.boolean() }).strict(),
    })
    .strict(),
);
const CheckoutEnvelope = registry.register(
  "CheckoutEnvelope",
  z
    .object({
      data: z
        .object({
          provider: z.literal("fake"),
          state: z.literal("pending"),
          url: z.string(),
        })
        .strict(),
    })
    .strict(),
);
const PortalEnvelope = registry.register(
  "PortalEnvelope",
  z
    .object({
      data: z.object({ provider: z.literal("fake"), url: z.string() }).strict(),
    })
    .strict(),
);
const WebhookEnvelope = registry.register(
  "WebhookEnvelope",
  z
    .object({
      data: z
        .object({
          disposition: z.enum(["applied", "duplicate", "out_of_order"]),
        })
        .strict(),
    })
    .strict(),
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

registry.registerPath({
  method: "post",
  path: "/api/auth/session",
  summary: "Create a session",
  request: {
    body: { content: { "application/json": { schema: signInSchema } } },
  },
  responses: {
    201: response(AuthSessionEnvelope, "A verified account session.", {
      data: {
        user: {
          id: "65c000000000000000000001",
          name: "Mira Chen",
          email: "owner@example.test",
          state: "verified",
          activeOrganizationId: "65b000000000000000000001",
          createdAt: "2026-06-10T09:00:00.000Z",
        },
        session: {
          id: "65d000000000000000000010",
          expiresAt: "2026-09-10T10:00:00.000Z",
          current: true,
        },
      },
    }),
    401: response(ErrorEnvelope, "Credentials are invalid.", internalExample),
    403: response(
      ErrorEnvelope,
      "The account cannot start a session.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/session",
  summary: "Get the current session",
  responses: {
    200: response(AuthSessionEnvelope, "The current session.", {}),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/auth/session",
  summary: "End the current session",
  responses: {
    204: { description: "The session ended." },
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/registration",
  summary: "Register an account",
  request: {
    body: { content: { "application/json": { schema: registrationSchema } } },
  },
  responses: {
    201: response(UserEnvelope, "The unverified account.", {}),
    400: response(
      ErrorEnvelope,
      "The account input is invalid.",
      validationExample,
    ),
    409: response(
      ErrorEnvelope,
      "The email is already in use.",
      conflictExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/password/forgot",
  summary: "Request password recovery",
  request: {
    body: { content: { "application/json": { schema: emailSchema } } },
  },
  responses: {
    202: response(AcceptedEnvelope, "The enumeration-safe response.", {
      data: { accepted: true },
    }),
    400: response(ErrorEnvelope, "The email is invalid.", validationExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/password/reset",
  summary: "Reset a password",
  request: {
    body: { content: { "application/json": { schema: resetPasswordSchema } } },
  },
  responses: {
    200: response(BooleanResultEnvelope, "The password was reset.", {
      data: { reset: true },
    }),
    400: response(
      ErrorEnvelope,
      "The token or password is invalid.",
      validationExample,
    ),
    410: response(ErrorEnvelope, "The token expired.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/verify-email",
  summary: "Verify an email address",
  request: {
    body: { content: { "application/json": { schema: tokenSchema } } },
  },
  responses: {
    200: response(UserEnvelope, "The verified account.", {}),
    400: response(ErrorEnvelope, "The token is invalid.", validationExample),
    410: response(ErrorEnvelope, "The token expired.", internalExample),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/verification/resend",
  summary: "Resend verification",
  request: {
    body: { content: { "application/json": { schema: emailSchema } } },
  },
  responses: {
    202: response(AcceptedEnvelope, "The resend was accepted.", {
      data: { accepted: true },
    }),
    429: response(
      ErrorEnvelope,
      "The resend is cooling down.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/auth/profile",
  summary: "Update the account profile",
  request: {
    body: { content: { "application/json": { schema: profileSchema } } },
  },
  responses: {
    200: response(UserEnvelope, "The updated account.", {}),
    400: response(ErrorEnvelope, "The profile is invalid.", validationExample),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/password/change",
  summary: "Change the current password",
  request: {
    body: { content: { "application/json": { schema: changePasswordSchema } } },
  },
  responses: {
    200: response(BooleanResultEnvelope, "The password changed.", {
      data: { changed: true },
    }),
    400: response(
      ErrorEnvelope,
      "The current password is invalid.",
      validationExample,
    ),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/sessions",
  summary: "List active sessions",
  responses: {
    200: response(SessionCollectionEnvelope, "Active account sessions.", {
      data: [],
    }),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/auth/sessions/{id}",
  summary: "Revoke an account session",
  request: { params: sessionParamsSchema },
  responses: {
    204: { description: "The session was revoked." },
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
    404: response(
      ErrorEnvelope,
      "The session does not exist.",
      notFoundExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/orgs",
  summary: "List account organizations",
  responses: {
    200: response(OrganizationCollectionEnvelope, "Organizations and roles.", {
      data: [],
    }),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/orgs",
  summary: "Create an organization",
  request: {
    body: {
      content: { "application/json": { schema: createOrganizationSchema } },
    },
  },
  responses: {
    201: response(
      OrganizationMembershipEnvelope,
      "The created organization and owner role.",
      {},
    ),
    400: response(
      ErrorEnvelope,
      "The organization is invalid.",
      validationExample,
    ),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/orgs/{id}/switch",
  summary: "Switch the active organization",
  request: { params: organizationParamsSchema },
  responses: {
    200: response(ActiveOrganizationEnvelope, "The active organization.", {}),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
    404: response(
      ErrorEnvelope,
      "The organization is unavailable.",
      notFoundExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/orgs/{id}/invitations",
  summary: "Invite an organization member",
  request: {
    params: organizationParamsSchema,
    body: { content: { "application/json": { schema: inviteSchema } } },
  },
  responses: {
    201: response(InvitationEnvelope, "The pending invitation.", {}),
    400: response(
      ErrorEnvelope,
      "The invitation is invalid.",
      validationExample,
    ),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
    403: response(
      ErrorEnvelope,
      "An elevated role is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/billing/plans",
  summary: "List subscription plans",
  responses: {
    200: response(PlanCollectionEnvelope, "Three deterministic plans.", {
      data: [],
    }),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/billing/subscription",
  summary: "Get the active subscription",
  responses: {
    200: response(
      SubscriptionEnvelope,
      "The active organization's subscription.",
      {},
    ),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
    404: response(
      ErrorEnvelope,
      "The subscription is unavailable.",
      notFoundExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/billing/invoices",
  summary: "List invoices",
  responses: {
    200: response(
      InvoiceCollectionEnvelope,
      "The active organization's invoices.",
      { data: [] },
    ),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/billing/entitlements/{key}",
  summary: "Resolve an entitlement",
  request: { params: entitlementParamsSchema },
  responses: {
    200: response(EntitlementEnvelope, "The resolved entitlement.", {}),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/billing/checkout",
  summary: "Create a checkout session",
  request: {
    body: { content: { "application/json": { schema: checkoutSchema } } },
  },
  responses: {
    201: response(CheckoutEnvelope, "A fake-provider checkout session.", {}),
    400: response(ErrorEnvelope, "The plan is invalid.", validationExample),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/billing/portal",
  summary: "Create a billing portal session",
  responses: {
    201: response(PortalEnvelope, "A fake-provider portal session.", {}),
    401: response(
      ErrorEnvelope,
      "Authentication is required.",
      internalExample,
    ),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/billing/webhook",
  summary: "Receive a signed billing event",
  request: {
    body: { content: { "application/json": { schema: webhookSchema } } },
  },
  responses: {
    200: response(WebhookEnvelope, "The ledger disposition.", {}),
    400: response(ErrorEnvelope, "The event is invalid.", validationExample),
    401: response(ErrorEnvelope, "The signature is invalid.", internalExample),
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
    title: "Northstar Workspace API",
    version: "1.0.0",
    description:
      "Authentication, organizations, subscriptions, entitlements, billing events, notes, and operational health.",
  },
});
