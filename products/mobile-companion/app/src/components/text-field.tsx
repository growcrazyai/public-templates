import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppText } from "./app-text";

type Props = TextInputProps & {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
};

export function TextField({ label, error, hint, style, multiline, ...props }: Props) {
  const { tokens } = useTheme();
  const help = error ?? hint;
  return (
    <View style={styles.group}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        aria-invalid={Boolean(error)}
        allowFontScaling
        multiline={multiline}
        placeholderTextColor={tokens.mutedForeground}
        selectionColor={tokens.focus}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: tokens.foreground,
            borderColor: error ? tokens.destructive : tokens.border,
            backgroundColor: tokens.surface,
          },
          style,
        ]}
        {...props}
      />
      {help ? (
        <AppText
          variant="caption"
          style={{ color: error ? tokens.destructive : tokens.mutedForeground }}
        >
          {help}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  input: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    lineHeight: 23,
  },
  multiline: { minHeight: 160, textAlignVertical: "top" },
});
