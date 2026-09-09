"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";
import type { Note } from "@/lib/api/client";

import { useDeleteNote } from "./use-notes";

export function NoteDetail({ note }: { note: Note }) {
  const [confirming, setConfirming] = useState(false);
  const mutation = useDeleteNote(note.id);
  const router = useRouter();
  const toast = useToast();

  async function remove() {
    try {
      await mutation.mutateAsync();
      setConfirming(false);
      toast({ title: "Note deleted", description: "The collection has been updated." });
      router.push("/examples/notes");
      router.refresh();
    } catch {
      setConfirming(false);
    }
  }

  return (
    <>
      <article className="rounded-xl border border-border bg-surface p-5 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {note.pinned ? <Icon className="size-4 text-accent-strong" name="pin" /> : null}
              <h2 className="break-words text-xl font-semibold">{note.title}</h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Updated {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(note.updatedAt))}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="secondary"><Link href={`/examples/notes/${note.id}/edit`}><Icon name="pencil" className="size-4" />Edit</Link></Button>
            <Button onClick={() => setConfirming(true)} variant="destructive"><Icon name="trash" className="size-4" />Delete</Button>
          </div>
        </div>
        <div className="prose-note mt-6 whitespace-pre-wrap">{note.body || "No body text"}</div>
        {mutation.isError ? <p className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">The note could not be deleted. It is still in your collection.</p> : null}
      </article>
      <ConfirmDialog
        confirmLabel="Delete note"
        description="This removes the note from the collection. This action cannot be undone."
        onConfirm={() => void remove()}
        onOpenChange={setConfirming}
        open={confirming}
        pending={mutation.isPending}
        title="Delete this note?"
      />
    </>
  );
}
