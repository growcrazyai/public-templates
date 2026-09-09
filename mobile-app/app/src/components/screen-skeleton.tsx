import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export function ScreenSkeleton({ rows = 5 }: { rows?: number }) {
  const [opacity] = useState(() => new Animated.Value(0.45));
  const { reduceMotion, tokens } = useTheme();

  useEffect(() => {
    if (reduceMotion) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion]);

  return (
    <View accessibilityLabel="Loading notes" accessibilityRole="progressbar" style={styles.root}>
      {Array.from({ length: rows }, (_, index) => (
        <Animated.View
          key={index}
          style={[styles.row, { backgroundColor: tokens.surfaceRaised, opacity }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md, paddingVertical: spacing.md },
  row: { height: 112, borderRadius: radii.lg },
});
