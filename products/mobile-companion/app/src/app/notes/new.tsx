import { router } from "expo-router";

import { NoteEditor } from "@/features/notes/note-editor";
import { useCreateNote } from "@/features/notes/use-notes";
import { Screen } from "@/components/screen";

export default function NewNoteScreen() {
  const mutation = useCreateNote();
  return (
    <Screen padded={false} edges={["bottom"]}>
      <NoteEditor
        onSave={async (input) => {
          const result = await mutation.mutateAsync(input);
          router.replace({ pathname: "/notes/[id]", params: { id: result.data.id } });
        }}
      />
    </Screen>
  );
}
