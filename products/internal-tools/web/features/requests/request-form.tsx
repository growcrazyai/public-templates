"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(120),
  type: z.enum(["expense", "access", "purchase"]),
  description: z.string().trim().min(10, "Describe what is needed").max(4_000),
  requesterName: z.string().trim().min(2, "Enter the requester's name").max(100),
  costCenter: z.string().trim().min(2, "Enter a cost center").max(80),
  amount: z.number().positive("Enter an amount above zero").max(1_000_000).optional(),
  approverId: z.enum(["67b000000000000000000001", "67b000000000000000000002"]),
}).superRefine((input, context) => {
  if ((input.type === "expense" || input.type === "purchase") && input.amount === undefined) context.addIssue({ code: "custom", path: ["amount"], message: "Enter the expected amount" });
});

export type RequestFormValues = z.infer<typeof schema>;
type SaveError = { message: string; fields?: Record<string, string[]> };

export function RequestForm({ save, onSaved }: { save: (values: RequestFormValues) => Promise<unknown>; onSaved: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm<RequestFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", type: "expense", description: "", requesterName: "", costCenter: "", approverId: "67b000000000000000000001" },
  });
  const type = watch("type");
  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try { await save(values); onSaved(); }
    catch (caught) {
      const error = caught as SaveError;
      for (const [field, messages] of Object.entries(error.fields ?? {})) {
        if (field in schema.shape) setError(field as keyof RequestFormValues, { type: "server", message: messages[0] ?? "Check this field" });
      }
      setFormError(error.message || "The request could not be saved. Your draft is still here.");
    }
  });

  return (
    <form className="space-y-8" noValidate onSubmit={submit}>
      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="mb-4 text-lg font-semibold">Request details</legend>
        <Field id="request-title" label="Title" error={errors.title?.message} className="md:col-span-2"><Input id="request-title" aria-describedby={errors.title ? "request-title-error" : undefined} aria-invalid={Boolean(errors.title)} {...register("title")} /></Field>
        <Field id="request-type" label="Type" error={errors.type?.message}><select aria-describedby={errors.type ? "request-type-error" : undefined} aria-invalid={Boolean(errors.type)} className="control w-full" id="request-type" {...register("type")}><option value="expense">Expense</option><option value="access">Access</option><option value="purchase">Purchase</option></select></Field>
        {(type === "expense" || type === "purchase") ? <Field id="request-amount" label="Expected amount" error={errors.amount?.message}><Input id="request-amount" aria-describedby={errors.amount ? "request-amount-error" : undefined} aria-invalid={Boolean(errors.amount)} inputMode="decimal" type="number" min="0" step="0.01" {...register("amount", { setValueAs: (value) => value === "" ? undefined : Number(value) })} /></Field> : null}
        <Field id="request-description" label="Business reason" error={errors.description?.message} className="md:col-span-2"><Textarea id="request-description" aria-describedby={errors.description ? "request-description-error" : undefined} aria-invalid={Boolean(errors.description)} {...register("description")} /></Field>
      </fieldset>
      <fieldset className="grid gap-5 border-t border-border pt-7 md:grid-cols-2">
        <legend className="text-lg font-semibold">Ownership and routing</legend>
        <Field id="requester-name" label="Requester" error={errors.requesterName?.message}><Input id="requester-name" aria-describedby={errors.requesterName ? "requester-name-error" : undefined} aria-invalid={Boolean(errors.requesterName)} {...register("requesterName")} /></Field>
        <Field id="cost-center" label="Cost center" error={errors.costCenter?.message}><Input id="cost-center" aria-describedby={errors.costCenter ? "cost-center-error" : undefined} aria-invalid={Boolean(errors.costCenter)} {...register("costCenter")} /></Field>
        <Field id="approver" label="Approver" error={errors.approverId?.message} className="md:col-span-2"><select aria-describedby={errors.approverId ? "approver-error" : undefined} aria-invalid={Boolean(errors.approverId)} className="control w-full" id="approver" {...register("approverId")}><option value="67b000000000000000000001">Leah Chen · Operations</option><option value="67b000000000000000000002">Owen Brooks · Finance</option></select></Field>
      </fieldset>
      {formError ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{formError}</p> : null}
      <Button disabled={isSubmitting} type="submit">{isSubmitting ? "Saving draft" : "Create draft"}</Button>
    </form>
  );
}

function Field({ id, label, error, className = "", children }: { id: string; label: string; error: string | undefined; className?: string; children: React.ReactNode }) {
  return <div className={`field-stack ${className}`}><label htmlFor={id}>{label}</label>{children}{error ? <p className="field-error" id={`${id}-error`}>{error}</p> : null}</div>;
}
