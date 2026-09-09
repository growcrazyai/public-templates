import { StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/theme/use-theme";

type Variant = "display" | "title" | "heading" | "body" | "label" | "caption";

export function AppText({ style, variant = "body", ...props }: TextProps & { variant?: Variant }) {
  const { tokens } = useTheme();
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={variant === "display" ? 1.7 : 2}
      style={[styles.base, styles[variant], { color: tokens.foreground }, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: { fontFamily: "System", fontSize: 16, lineHeight: 24 },
  display: { fontSize: 36, fontWeight: "700", letterSpacing: -1.2, lineHeight: 42 },
  title: { fontSize: 28, fontWeight: "700", letterSpacing: -0.7, lineHeight: 34 },
  heading: { fontSize: 20, fontWeight: "700", letterSpacing: -0.2, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: "400", lineHeight: 24 },
  label: { fontSize: 15, fontWeight: "600", lineHeight: 20 },
  caption: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
});
