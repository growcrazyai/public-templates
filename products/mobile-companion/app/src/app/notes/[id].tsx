import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { useNote } from "@/features/notes/use-notes";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export default function NoteDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === "string" ? params.id : "";
  const validId = /^[a-f0-9]{24}$/.test(id);
  const query = useNote(id);
  const { tokens } = useTheme();

  if (!validId) {
    return (
      <Screen>
        <ErrorState
          title="This item link is incomplete"
          message="Return to Items and choose a record from the list."
          onRetry={() => router.replace("/(tabs)/notes")}
        />
      </Screen>
    );
  }
  if (query.isPending)
    return (
      <Screen>
        <ScreenSkeleton rows={3} />
      </Screen>
    );
  if (query.isError) {
    return (
      <Screen>
        <ErrorState
          title="Item unavailable"
          message={query.error.message}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  const note = query.data.data;
  return (
    <Screen scroll style={styles.root}>
      <View style={styles.heading}>
        {note.pinned ? (
          <AppText variant="caption" style={{ color: tokens.accentStrong }}>
            PINNED ITEM
          </AppText>
        ) : null}
        <AppText accessibilityRole="header" variant="display">
          {note.title}
        </AppText>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          Updated {new Date(note.updatedAt).toLocaleString()}
        </AppText>
      </View>
      <View style={styles.attributes}>
        <AppText variant="label">{note.status.replace("-", " ")}</AppText>
        <AppText variant="label">{note.priority} priority</AppText>
      </View>
      <View style={[styles.paper, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <AppText style={styles.body}>{note.body || "No additional text."}</AppText>
      </View>
      <AppButton
        label="Edit item"
        onPress={() => router.push({ pathname: "/notes/[id]/edit", params: { id: note.id } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  heading: { gap: spacing.sm, paddingTop: spacing.lg },
  paper: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.xl },
  attributes: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  body: { lineHeight: 28 },
});
