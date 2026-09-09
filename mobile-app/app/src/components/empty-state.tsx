import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppButton } from "./app-button";
import { AppText } from "./app-text";

type Props = { title: string; message: string; actionLabel?: string; onAction?: () => void };

export function EmptyState({ title, message, actionLabel, onAction }: Props) {
  const { tokens } = useTheme();
  return (
    <View style={styles.root}>
      <View style={[styles.mark, { backgroundColor: tokens.accentSoft }]} accessible={false} />
      <AppText accessibilityRole="summary" variant="heading">
        {title}
      </AppText>
      <AppText style={[styles.message, { color: tokens.mutedForeground }]}>{message}</AppText>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} tone="quiet" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl + spacing.xl,
  },
  mark: { width: 52, height: 6, borderRadius: 3, marginBottom: spacing.sm },
  message: { maxWidth: 300, textAlign: "center" },
});
