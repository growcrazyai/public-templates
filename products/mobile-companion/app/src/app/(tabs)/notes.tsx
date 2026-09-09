import { NoteList } from "@/features/notes/note-list";
import { AppText } from "@/components/app-text";
import { OfflineBanner } from "@/components/offline-banner";
import { Screen } from "@/components/screen";
import { spacing } from "@/theme/tokens";

export default function NotesScreen() {
  return (
    <Screen edges={["top"]} style={{ gap: spacing.md }}>
      <AppText accessibilityRole="header" variant="title">
        Items
      </AppText>
      <OfflineBanner />
      <NoteList />
    </Screen>
  );
}
