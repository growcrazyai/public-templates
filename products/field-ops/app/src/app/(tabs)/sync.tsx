import { StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { useOutbox } from "@/features/jobs/use-jobs";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export default function SyncScreen() {
  const { entries, retry, replayPending } = useOutbox();
  const { tokens } = useTheme();
  return (
    <Screen scroll style={styles.root}>
      <AppText accessibilityRole="header" variant="title">
        Sync status
      </AppText>
      <AppText style={{ color: tokens.mutedForeground }}>
        Updates are stored on this device before they are sent.
      </AppText>
      <AppButton label="Replay pending updates" tone="quiet" onPress={() => void replayPending()} />
      {__DEV__ ? (
        <AppButton
          label="Open state gallery"
          tone="quiet"
          onPress={() => router.push("/dev/states")}
        />
      ) : null}
      {entries.length === 0 ? (
        <EmptyState title="Nothing waiting" message="Offline checklist updates will appear here." />
      ) : (
        entries.toReversed().map((entry) => (
          <View
            key={entry.id}
            style={[
              styles.entry,
              {
                backgroundColor: tokens.surface,
                borderColor:
                  entry.status === "failed" || entry.status === "conflict"
                    ? tokens.destructive
                    : tokens.border,
              },
            ]}
          >
            <View style={styles.copy}>
              <AppText variant="heading">{entry.stepTitle}</AppText>
              <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
                {entry.status}
                {entry.status === "conflict" ? " · job reassigned" : ""}
              </AppText>
              {entry.message ? (
                <AppText accessibilityRole="alert" style={{ color: tokens.destructive }}>
                  {entry.message}
                </AppText>
              ) : null}
            </View>
            {entry.status === "failed" || entry.status === "conflict" ? (
              <AppButton label="Retry sync" tone="quiet" onPress={() => void retry(entry.id)} />
            ) : null}
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  entry: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.md },
  copy: { gap: spacing.xs },
});
