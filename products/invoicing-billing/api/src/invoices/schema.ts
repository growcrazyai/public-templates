import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
extendZodWithOpenApi(z);

export const invoiceStatusSchema = z.enum([
  "draft",
  "sent",
  "paid",
  "overdue",
  "void",
]);
export const invoiceLineSchema = z
  .object({
    id: z.string(),
    description: z.string(),
    quantity: z.number().int().positive(),
    unitPriceCents: z.number().int().nonnegative(),
    amountCents: z.number().int().nonnegative(),
  })
  .strict();
export const invoiceSchema = z
  .object({
    id: z.string().length(24),
    number: z.string(),
    clientId: z.string().length(24),
    clientName: z.string(),
    status: invoiceStatusSchema,
    issuedAt: z.iso.datetime().nullable(),
    dueDate: z.iso.date(),
    lineItems: z.array(invoiceLineSchema).min(1),
    taxRateBps: z.number().int().min(0).max(10_000),
    subtotalCents: z.number().int().nonnegative(),
    taxCents: z.number().int().nonnegative(),
    totalCents: z.number().int().nonnegative(),
    amountDueCents: z.number().int().nonnegative(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export const createInvoiceSchema = z
  .object({
    clientId: z.string().regex(/^[a-f0-9]{24}$/),
    dueDate: z.iso.date(),
    taxRateBps: z.number().int().min(0).max(10_000),
    lineItems: z
      .array(
        z
          .object({
            description: z.string().trim().min(2).max(160),
            quantity: z.number().int().min(1).max(10_000),
            unitPriceCents: z.number().int().min(0).max(100_000_000),
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();
export const listInvoicesQuerySchema = z
  .object({ status: invoiceStatusSchema.optional() })
  .strict();
export const invoiceIdParamsSchema = z
  .object({ id: z.string().regex(/^[a-f0-9]{24}$/) })
  .strict();
export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceStatus = z.infer<typeof invoiceStatusSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
