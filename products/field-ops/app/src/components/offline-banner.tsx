import { useNetInfo } from "@react-native-community/netinfo";
import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { AppText } from "./app-text";

export function OfflineBanner({ forceOffline = false }: { forceOffline?: boolean }) {
  const network = useNetInfo();
  const { tokens } = useTheme();
  const offline =
    forceOffline || network.isConnected === false || network.isInternetReachable === false;
  if (!offline) return null;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: tokens.accentSoft }]}>
      <AppText variant="caption" style={{ color: tokens.accentStrong }}>
        Offline · showing saved jobs. Updates will wait on this device.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: "center" },
});
