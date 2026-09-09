import { router, useLocalSearchParams } from "expo-router";

import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { NoteEditor } from "@/features/notes/note-editor";
import { useDeleteNote, useNote, useUpdateNote } from "@/features/notes/use-notes";

function Editor({ id }: { id: string }) {
  const query = useNote(id);
  if (query.isPending) return <ScreenSkeleton rows={3} />;
  if (query.isError) {
    return (
      <ErrorState
        title="Editor unavailable"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <LoadedEditor note={query.data.data} />;
}

function LoadedEditor({ note }: { note: NonNullable<ReturnType<typeof useNote>["data"]>["data"] }) {
  const update = useUpdateNote(note);
  const remove = useDeleteNote(note);
  return (
    <NoteEditor
      initialValue={note}
      onSave={async (input) => {
        await update.mutateAsync(input);
        router.back();
      }}
      onDelete={async () => {
        await remove.mutateAsync();
        router.dismissAll();
        router.replace("/(tabs)/notes");
      }}
    />
  );
}

export default function EditNoteScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === "string" ? params.id : "";
  return (
    <Screen padded={false} edges={["bottom"]}>
      {/^[a-f0-9]{24}$/.test(id) ? (
        <Editor id={id} />
      ) : (
        <ErrorState
          title="This note link is incomplete"
          message="Return to the notebook and choose a note to edit."
          onRetry={() => router.replace("/(tabs)/notes")}
        />
      )}
    </Screen>
  );
}
