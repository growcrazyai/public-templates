import { Pressable, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import type { Notification } from "@/lib/api/client";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

const DEMO_NOW = "2026-09-03T10:30:00.000Z";

export function NotificationList({
  notifications,
  onOpen,
  onMarkRead,
  onMarkAllRead,
  onLoadMore,
  hasMore = false,
  markingAll = false,
}: {
  notifications: Notification[];
  onOpen: (deepLink: string) => void;
  onMarkRead: (notification: Notification) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onLoadMore?: () => void;
  hasMore?: boolean;
  markingAll?: boolean;
}) {
  const { tokens } = useTheme();
  return (
    <View style={styles.root}>
      <View style={styles.actions}>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          {
            notifications.filter(
              (item) =>
                item.readAt === null &&
                (item.expiresAt === null || item.expiresAt > DEMO_NOW),
            ).length
          }{" "}
          unread on this page
        </AppText>
        <AppButton
          label="Mark all read"
          tone="quiet"
          loading={markingAll}
          onPress={() => void onMarkAllRead().catch(() => undefined)}
        />
      </View>
      {notifications.map((item) => {
        const expired = item.expiresAt !== null && item.expiresAt <= DEMO_NOW;
        const unavailable = !item.targetValid;
        const state = expired
          ? "Expired"
          : unavailable
            ? "Link unavailable"
            : item.readAt
              ? "Read"
              : "Unread";
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${state}`}
            accessibilityHint={
              expired || unavailable ? "No destination is available" : "Opens the related item"
            }
            onPress={() => {
              if (expired || unavailable) return;
              void onMarkRead(item)
                .then(() => onOpen(item.deepLink))
                .catch(() => undefined);
            }}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: item.readAt ? tokens.surface : tokens.accentSoft,
                borderColor: tokens.border,
              },
              pressed && !expired && !unavailable && { opacity: 0.72 },
            ]}
          >
            <View style={styles.rowHeading}>
              <AppText variant="heading" style={styles.title}>
                {item.title}
              </AppText>
              <AppText
                variant="caption"
                style={{
                  color:
                    expired || unavailable
                      ? tokens.destructive
                      : item.readAt
                        ? tokens.mutedForeground
                        : tokens.accentStrong,
                }}
              >
                {state}
              </AppText>
            </View>
            <AppText style={{ color: tokens.mutedForeground }}>{item.body}</AppText>
            <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
              {new Date(item.createdAt).toLocaleString()}
            </AppText>
          </Pressable>
        );
      })}
      {hasMore && onLoadMore ? (
        <AppButton label="Load older notifications" tone="quiet" onPress={onLoadMore} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md, paddingBottom: spacing.xxl },
  actions: {
    minHeight: touchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  row: {
    minHeight: touchTarget,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: radii.lg,
    gap: spacing.sm,
  },
  rowHeading: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  title: { flex: 1 },
});
