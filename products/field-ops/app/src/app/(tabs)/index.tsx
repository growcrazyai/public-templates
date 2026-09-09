import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";
import { useJobs, useOutbox } from "@/features/jobs/use-jobs";

export default function TodayScreen() {
  const { tokens } = useTheme();
  const today = useJobs("today");
  const { entries } = useOutbox();
  const waiting = entries.filter(
    (entry) =>
      entry.status === "pending" || entry.status === "failed" || entry.status === "conflict",
  ).length;
  return (
    <Screen scroll>
      <View style={styles.hero}>
        <AppText variant="caption" style={{ color: tokens.accentStrong }}>
          FIELDMARK · TODAY
        </AppText>
        <AppText accessibilityRole="header" variant="display">
          Know the next site. Keep every update.
        </AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          {today.isPending
            ? "Loading today’s route…"
            : `${today.data?.data.length ?? 0} jobs scheduled today · ${waiting} updates waiting to sync.`}
        </AppText>
        <AppButton label="Open jobs" onPress={() => router.push("/(tabs)/jobs")} />
      </View>
      <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          STORED BEFORE SENT
        </AppText>
        <AppText variant="heading">Checklist work survives a lost signal.</AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          Complete steps in the field. Pending updates replay when the connection returns, and
          assignment conflicts stay visible until resolved.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.lg,
    paddingTop: spacing.xxl + spacing.lg + spacing.xs,
    paddingBottom: spacing.xxl + spacing.lg,
  },
  card: { gap: spacing.md, borderWidth: 1, borderRadius: radii.lg, padding: spacing.xl },
});
