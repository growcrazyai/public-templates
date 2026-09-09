import { Pressable, StyleSheet, View } from "react-native";

import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppText } from "./app-text";

type Props = {
  title: string;
  body: string;
  meta: string;
  pinned?: boolean;
  onPress: () => void;
};

export function ListRow({ title, body, meta, pinned = false, onPress }: Props) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${pinned ? "Pinned item" : "Item"}: ${title}`}
      accessibilityHint="Opens item details"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? tokens.accentSoft : tokens.surface,
          borderColor: pinned ? tokens.accent : tokens.border,
        },
      ]}
    >
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          {pinned ? <View style={[styles.pin, { backgroundColor: tokens.accent }]} /> : null}
          <AppText variant="heading" numberOfLines={1} style={styles.title}>
            {title}
          </AppText>
        </View>
        <AppText numberOfLines={2} style={{ color: tokens.mutedForeground }}>
          {body || "No additional text"}
        </AppText>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          {meta}
        </AppText>
      </View>
      <AppText accessibilityElementsHidden style={{ color: tokens.mutedForeground }}>
        ›
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  copy: { flex: 1, gap: spacing.sm },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { flex: 1 },
  pin: { width: 7, height: 7, borderRadius: 4 },
});
