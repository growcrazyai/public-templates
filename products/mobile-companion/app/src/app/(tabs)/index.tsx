import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { ErrorState } from "@/components/error-state";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { useNotifications } from "@/features/notifications/use-notifications";
import { useItemSummary } from "@/features/notes/use-notes";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export default function HomeScreen() {
  const summary = useItemSummary();
  const notifications = useNotifications();
  const { tokens } = useTheme();
  const unread = notifications.data?.pages[0]?.meta.unreadCount ?? 0;
  if (summary.isPending) return <Screen><ScreenSkeleton rows={5} /></Screen>;
  if (summary.isError) return <Screen><ErrorState title="Summary unavailable" message="Open Items to use the saved record while this view reconnects." onRetry={() => void summary.refetch()} /></Screen>;
  return <Screen scroll style={styles.root}>
    <View style={styles.topline}><View style={styles.heading}><AppText variant="caption" style={{ color: tokens.accentStrong }}>POCKETDESK · NOW</AppText><AppText accessibilityRole="header" variant="title">Ready for the next action.</AppText></View><NotificationBell unreadCount={unread} onPress={() => router.push("/notifications")} /></View>
    <View style={[styles.counts, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
      <Count label="To do" value={summary.data.counts.todo} />
      <Count label="In progress" value={summary.data.counts.inProgress} />
      <Count label="Done" value={summary.data.counts.done} />
    </View>
    <View style={styles.actions}><AppButton label="New item" onPress={() => router.push("/notes/new")} /><AppButton label="Open all items" tone="quiet" onPress={() => router.push("/(tabs)/notes")} /></View>
    <View style={styles.section}><AppText variant="heading">Recent activity</AppText>{summary.data.recent.map((item) => <ListRow key={item.id} title={item.title} body={item.body} meta={`${item.priority} priority · ${item.status.replace("-", " ")}`} pinned={item.pinned} onPress={() => router.push({ pathname: "/notes/[id]", params: { id: item.id } })} />)}</View>
  </Screen>;
}

function Count({ label, value }: { label: string; value: number }) {
  const { tokens } = useTheme();
  return <View style={styles.count}><AppText variant="display">{value}</AppText><AppText variant="caption" style={{ color: tokens.mutedForeground }}>{label}</AppText></View>;
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  topline: { flexDirection: "row", alignItems: "flex-start", gap: spacing.lg, paddingTop: spacing.lg },
  heading: { flex: 1, gap: spacing.sm },
  counts: { flexDirection: "row", borderWidth: 1, borderRadius: radii.lg, overflow: "hidden" },
  count: { flex: 1, minHeight: 104, justifyContent: "center", padding: spacing.md },
  actions: { gap: spacing.md },
  section: { gap: spacing.md, paddingBottom: spacing.xl },
});
