import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export default function TodayScreen() {
  const { tokens } = useTheme();
  return (
    <Screen scroll>
      <View style={styles.hero}>
        <AppText variant="caption" style={{ color: tokens.accentStrong }}>
          FIELDNOTES · TODAY
        </AppText>
        <AppText accessibilityRole="header" variant="display">
          Keep the thought. Lose the clutter.
        </AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          A small, resilient notebook for decisions, observations, and the next useful detail.
        </AppText>
        <AppButton label="Open notes" onPress={() => router.push("/(tabs)/notes")} />
      </View>
      <View style={[styles.card, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          BUILT FOR INTERRUPTIONS
        </AppText>
        <AppText variant="heading">Readable when the signal disappears.</AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          Recent notes remain on this device while the app quietly checks for changes when you
          reconnect.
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
