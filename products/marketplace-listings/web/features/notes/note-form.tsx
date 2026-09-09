"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const noteFormSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(120, "Keep the title under 120 characters"),
  body: z.string().max(10_000, "Keep the note under 10,000 characters"),
  pinned: z.boolean(),
});

export type NoteFormValues = z.infer<typeof noteFormSchema>;
type SaveError = { message: string; fields?: Record<string, string[]> };

export function NoteForm({
  mode,
  initialValues = { title: "", body: "", pinned: false },
  save,
  onSaved,
}: {
  mode: "create" | "edit";
  initialValues?: NoteFormValues;
  save: (values: NoteFormValues) => Promise<unknown>;
  onSaved?: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NoteFormValues>({ resolver: zodResolver(noteFormSchema), defaultValues: initialValues });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save(values);
      onSaved?.();
    } catch (caught) {
      const error = caught as SaveError;
      for (const [field, messages] of Object.entries(error.fields ?? {})) {
        if (field === "title" || field === "body" || field === "pinned") {
          setError(field, { type: "server", message: messages[0] ?? "Check this field" });
        }
      }
      setFormError(error.message || "The note could not be saved. Your draft is still here.");
    }
  });

  return (
    <form className="space-y-6" onSubmit={submit} noValidate>
      <div className="field-stack">
        <label htmlFor="note-title">Title</label>
        <Input id="note-title" aria-describedby={errors.title ? "note-title-error" : undefined} aria-invalid={Boolean(errors.title)} {...register("title")} />
        {errors.title ? <p id="note-title-error" className="field-error">{errors.title.message}</p> : <p className="field-help">Use a title you will recognize in the list.</p>}
      </div>
      <div className="field-stack">
        <label htmlFor="note-body">Body</label>
        <Textarea id="note-body" aria-describedby={errors.body ? "note-body-error" : undefined} aria-invalid={Boolean(errors.body)} {...register("body")} />
        {errors.body ? <p id="note-body-error" className="field-error">{errors.body.message}</p> : <p className="field-help">Plain text and line breaks are preserved.</p>}
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
        <input className="size-4 accent-accent" type="checkbox" {...register("pinned")} />
        Pin this note
      </label>
      {formError ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{formError}</p> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving note" : mode === "create" ? "Create note" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
