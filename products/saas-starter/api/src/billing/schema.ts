import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const subscriptionStatusSchema = z.enum([
  "free",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "incomplete",
]);
export const billingIntervalSchema = z.enum(["monthly", "yearly"]);
export const planSchema = z
  .object({
    id: z.enum(["free", "team", "scale"]),
    name: z.string(),
    monthlyPrice: z.number().int().nonnegative(),
    yearlyPrice: z.number().int().nonnegative(),
    seatLimit: z.number().int().positive(),
    features: z.array(z.string()),
  })
  .strict();
export const subscriptionSchema = z
  .object({
    organizationId: z.string().length(24),
    planId: z.enum(["free", "team", "scale"]),
    status: subscriptionStatusSchema,
    interval: billingIntervalSchema,
    renewsAt: z.iso.datetime().nullable(),
    usage: z
      .object({
        seats: z.number().int().nonnegative(),
        seatLimit: z.number().int().positive(),
      })
      .strict(),
    lastEventAt: z.iso.datetime(),
  })
  .strict();
export const invoiceSchema = z
  .object({
    id: z.string().length(24),
    organizationId: z.string().length(24),
    issuedAt: z.iso.datetime(),
    amount: z.number().int().nonnegative(),
    currency: z.literal("USD"),
    status: z.enum(["paid", "open", "void"]),
  })
  .strict();
export const checkoutSchema = z
  .object({
    planId: z.enum(["free", "team", "scale"]),
    interval: billingIntervalSchema,
  })
  .strict();
export const entitlementParamsSchema = z
  .object({ key: z.string().min(1).max(80) })
  .strict();
export const webhookSchema = z
  .object({
    eventId: z.string().min(3).max(100),
    createdAt: z.iso.datetime(),
    type: z.literal("subscription.updated"),
    organizationId: z.string().length(24),
    status: subscriptionStatusSchema,
  })
  .strict();

export type Plan = z.infer<typeof planSchema>;
export type Subscription = z.infer<typeof subscriptionSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type WebhookInput = z.infer<typeof webhookSchema>;
