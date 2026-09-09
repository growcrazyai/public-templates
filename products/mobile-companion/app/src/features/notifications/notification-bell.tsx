import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export function NotificationBell({
  unreadCount,
  onPress,
}: {
  unreadCount: number;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Notifications, ${unreadCount} unread`}
      accessibilityHint="Opens the notification inbox"
      onPress={onPress}
      style={({ pressed }) => [
        styles.bell,
        { backgroundColor: tokens.surface, borderColor: tokens.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name="notifications-outline" size={22} color={tokens.foreground} />
      {unreadCount > 0 ? (
        <View style={[styles.badge, { backgroundColor: tokens.destructive }]}>
          <AppText variant="caption" style={{ color: tokens.destructiveForeground }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: {
    width: touchTarget,
    height: touchTarget,
    borderWidth: 1,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -spacing.xs,
    right: -spacing.xs,
    minWidth: 20,
    height: 20,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
