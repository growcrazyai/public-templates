import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { listNotifications, markAllNotificationsRead, markNotificationRead, type Notification } from "@/lib/api/client";

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ["notifications"],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => listNotifications(pageParam, signal),
    getNextPageParam: (page) => page.pageInfo.nextCursor ?? undefined,
    refetchInterval: 30_000,
  });
}

export function useReadNotification() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (notification: Notification) => markNotificationRead(notification.id),
    onSettled: () => client.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useReadAllNotifications() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSettled: () => client.invalidateQueries({ queryKey: ["notifications"] }),
  });
}
