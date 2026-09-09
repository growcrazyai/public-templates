import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppButton } from "./app-button";
import { AppText } from "./app-text";

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  const { tokens } = useTheme();
  return (
    <View style={styles.root}>
      <AppText accessibilityRole="alert" accessibilityLiveRegion="assertive" variant="heading">
        {title}
      </AppText>
      <AppText style={{ color: tokens.mutedForeground }}>{message}</AppText>
      <AppButton label="Try again" onPress={onRetry} tone="quiet" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "flex-start",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl + spacing.lg,
  },
});
