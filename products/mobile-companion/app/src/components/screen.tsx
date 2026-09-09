import { StatusBar } from "expo-status-bar";
import { type PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View, type ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

type Props = PropsWithChildren<
  ViewProps & {
    scroll?: boolean;
    padded?: boolean;
    edges?: ("top" | "right" | "bottom" | "left")[];
  }
>;

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = ["top", "bottom"],
  style,
  ...props
}: Props) {
  const { scheme, tokens } = useTheme();
  const contentStyle = [styles.content, padded && styles.padded, style];
  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: tokens.canvas }]}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {scroll ? (
        <ScrollView contentContainerStyle={contentStyle} {...props}>
          {children}
        </ScrollView>
      ) : (
        <View style={contentStyle} {...props}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flexGrow: 1 },
  padded: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
