import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const paymentSchema = z
  .object({
    id: z.string().length(24),
    invoiceId: z.string().length(24),
    invoiceNumber: z.string(),
    clientName: z.string(),
    amountCents: z.number().int().positive(),
    provider: z.literal("fake"),
    providerRef: z.string(),
    paidAt: z.iso.datetime(),
  })
  .strict();
export const checkoutSessionSchema = z
  .object({
    id: z.string(),
    invoiceId: z.string().length(24),
    amountCents: z.number().int().positive(),
    provider: z.literal("fake"),
    status: z.enum(["pending", "succeeded", "canceled"]),
    expiresAt: z.iso.datetime(),
  })
  .strict();
export const createCheckoutSchema = z
  .object({ invoiceId: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export const paymentEventSchema = z
  .object({
    eventId: z.string().min(3).max(100),
    createdAt: z.iso.datetime(),
    type: z.literal("payment.succeeded"),
    sessionId: z.string(),
    invoiceId: z.string().length(24),
    amountCents: z.number().int().positive(),
  })
  .strict();
export const sessionParamsSchema = z
  .object({ id: z.string().min(3).max(100) })
  .strict();
export type Payment = z.infer<typeof paymentSchema>;
export type CheckoutSession = z.infer<typeof checkoutSessionSchema>;
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
export type PaymentEvent = z.infer<typeof paymentEventSchema>;
export type StoredPaymentEvent = PaymentEvent & {
  disposition: "applied" | "duplicate" | "out_of_order";
};
