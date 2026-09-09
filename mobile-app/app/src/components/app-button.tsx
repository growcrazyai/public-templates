import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from "react-native";

import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppText } from "./app-text";

type Props = PressableProps & {
  label: string;
  loading?: boolean;
  tone?: "primary" | "quiet" | "danger";
};

export function AppButton({
  label,
  loading = false,
  tone = "primary",
  disabled,
  style,
  ...props
}: Props) {
  const { tokens } = useTheme();
  const isDisabled = Boolean(disabled || loading);
  const palette = {
    primary: { background: tokens.accent, foreground: tokens.accentForeground },
    quiet: { background: tokens.accentSoft, foreground: tokens.accentStrong },
    danger: { background: tokens.destructive, foreground: tokens.destructiveForeground },
  }[tone];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.button,
        {
          backgroundColor: palette.background,
          opacity: state.pressed ? 0.72 : isDisabled ? 0.45 : 1,
        },
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={palette.foreground} accessibilityLabel="Saving" />
      ) : (
        <AppText variant="label" style={{ color: palette.foreground }}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: touchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
  },
});
