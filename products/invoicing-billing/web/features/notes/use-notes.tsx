"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { useToast } from "@/components/ui/toast";
import { api, type CreateNoteInput, type NotesPage, type UpdateNoteInput } from "@/lib/api/client";

import { FilterBar } from "./filter-bar";
import { NoteForm } from "./note-form";
import { NotesTable, type NotesQuery } from "./notes-table";

const notesKey = (query: NotesQuery) => ["notes", query] as const;

export function NotesController({ initialData, query }: { initialData: NotesPage; query: NotesQuery }) {
  const result = useQuery({
    queryKey: notesKey(query),
    queryFn: ({ signal }) => api.listNotes(query, signal),
    initialData,
  });

  return (
    <div className="space-y-5">
      <FilterBar query={query} />
      {result.isFetching && !result.isPending ? (
        <p aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-accent" /> Refreshing notes
        </p>
      ) : null}
      {result.isPending ? <PageSkeleton /> : result.isError ? (
        <ErrorState retry={() => void result.refetch()} />
      ) : result.data.data.length === 0 ? (
        <EmptyState filtered={Boolean(query.q)} />
      ) : (
        <NotesTable notes={result.data.data} pageInfo={result.data.pageInfo} query={query} />
      )}
    </div>
  );
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNoteInput) => api.createNote(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
}

export function useUpdateNote(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateNoteInput) => api.updateNote(id, input),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["notes"] }),
      queryClient.invalidateQueries({ queryKey: ["note", id] }),
    ]),
  });
}

export function useDeleteNote(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.deleteNote(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
}

export function CreateNoteForm() {
  const mutation = useCreateNote();
  const router = useRouter();
  const toast = useToast();
  return (
    <NoteForm
      mode="create"
      save={(values) => mutation.mutateAsync(values)}
      onSaved={() => {
        toast({ title: "Note created", description: "The note is ready in your collection." });
        router.push("/examples/notes");
        router.refresh();
      }}
    />
  );
}

export function EditNoteForm({ note }: { note: import("@/lib/api/client").Note }) {
  const mutation = useUpdateNote(note.id);
  const router = useRouter();
  const toast = useToast();
  return (
    <NoteForm
      mode="edit"
      initialValues={{ title: note.title, body: note.body, pinned: note.pinned }}
      save={(values) => mutation.mutateAsync({ ...values, updatedAt: note.updatedAt })}
      onSaved={() => {
        toast({ title: "Changes saved", description: "The note now shows your latest edits." });
        router.push(`/examples/notes/${note.id}`);
        router.refresh();
      }}
    />
  );
}
