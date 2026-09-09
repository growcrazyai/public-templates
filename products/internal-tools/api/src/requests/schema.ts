import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const requestTypeSchema = z.enum(["expense", "access", "purchase"]);
export const requestStatusSchema = z.enum(["draft", "submitted", "approved", "rejected", "archived"]);
export const transitionActionSchema = z.enum(["submit", "approve", "reject", "archive"]);

export const approverSchema = z.object({
  id: z.string().length(24),
  name: z.string().min(1),
  email: z.email(),
}).strict();

export const auditEntrySchema = z.object({
  id: z.string().length(24),
  action: z.enum(["created", "submitted", "approved", "rejected", "archived"]),
  actorId: z.string().min(1),
  actorName: z.string().min(1),
  fromStatus: requestStatusSchema.nullable(),
  toStatus: requestStatusSchema,
  note: z.string().max(500).optional(),
  occurredAt: z.iso.datetime(),
}).strict();

export const requestSchema = z.object({
  id: z.string().length(24),
  title: z.string().min(1).max(120),
  type: requestTypeSchema,
  description: z.string().min(1).max(4_000),
  requesterName: z.string().min(1).max(100),
  costCenter: z.string().min(1).max(80),
  amount: z.number().positive().max(1_000_000).optional(),
  approver: approverSchema,
  status: requestStatusSchema,
  auditTrail: z.array(auditEntrySchema),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}).strict();

export type InternalRequest = z.infer<typeof requestSchema>;
export type Approver = z.infer<typeof approverSchema>;
export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type RequestStatus = z.infer<typeof requestStatusSchema>;
export type TransitionAction = z.infer<typeof transitionActionSchema>;

export const requestSortSchema = z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]);
export const listRequestsQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  status: requestStatusSchema.optional(),
  type: requestTypeSchema.optional(),
  approverId: z.string().length(24).optional(),
  sort: requestSortSchema.default("updated-desc"),
  page: z.coerce.number().int().min(1).default(1),
}).strict();

export const createRequestSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(120),
  type: requestTypeSchema,
  description: z.string().trim().min(10, "Describe what is needed").max(4_000),
  requesterName: z.string().trim().min(2, "Enter the requester's name").max(100),
  costCenter: z.string().trim().min(2, "Enter a cost center").max(80),
  amount: z.number().positive("Enter an amount above zero").max(1_000_000).optional(),
  approverId: z.string().length(24),
}).strict().superRefine((input, context) => {
  if ((input.type === "expense" || input.type === "purchase") && input.amount === undefined) {
    context.addIssue({ code: "custom", path: ["amount"], message: "Enter the expected amount" });
  }
});

export const transitionRequestSchema = z.object({
  action: transitionActionSchema,
  actorId: z.string().min(1).max(120),
  actorName: z.string().trim().min(1).max(100),
  note: z.string().trim().max(500).optional(),
}).strict();

export const requestParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();

export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type TransitionRequestInput = z.infer<typeof transitionRequestSchema>;
