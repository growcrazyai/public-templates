import { router } from "expo-router";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { NotificationList } from "@/features/notifications/notification-list";
import {
  useNotifications,
  useReadAllNotifications,
  useReadNotification,
} from "@/features/notifications/use-notifications";
import { spacing } from "@/theme/tokens";

export default function NotificationsScreen() {
  const query = useNotifications();
  const read = useReadNotification();
  const readAll = useReadAllNotifications();
  if (query.isPending)
    return (
      <Screen>
        <ScreenSkeleton rows={5} />
      </Screen>
    );
  if (query.isError)
    return (
      <Screen>
        <ErrorState
          title="Inbox unavailable"
          message="Saved items remain available. Try the inbox again."
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  const notifications = query.data.pages.flatMap((page) => page.data);
  const mutationFailed = read.isError || readAll.isError;
  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <AppText accessibilityRole="header" variant="title">
        Notifications
      </AppText>
      <AppButton
        label="Notification preferences"
        tone="quiet"
        onPress={() => router.push("/notifications/preferences")}
      />
      {mutationFailed ? (
        <AppText accessibilityRole="alert">
          The inbox did not change. Check the connection and try again.
        </AppText>
      ) : null}
      {notifications.length === 0 ? (
        <EmptyState title="Inbox clear" message="Updates tied to your items will appear here." />
      ) : (
        <NotificationList
          notifications={notifications}
          onOpen={(deepLink) => router.push(deepLink as never)}
          onMarkRead={async (notification) => {
            await read.mutateAsync(notification);
          }}
          onMarkAllRead={async () => {
            await readAll.mutateAsync();
          }}
          markingAll={readAll.isPending}
          hasMore={Boolean(query.hasNextPage)}
          onLoadMore={() => void query.fetchNextPage()}
        />
      )}
    </Screen>
  );
}
