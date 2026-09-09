import { render, userEvent } from "@testing-library/react-native";

import { NotificationBell } from "@/features/notifications/notification-bell";
import { NotificationList } from "@/features/notifications/notification-list";
import type { Notification } from "@/lib/api/client";

const notifications: Notification[] = [
  {
    id: "66b000000000000000000001",
    title: "Review requested",
    body: "Release checklist is ready.",
    deepLink: "/notes/65a000000000000000000001",
    itemId: "65a000000000000000000001",
    targetValid: true,
    createdAt: "2026-09-03T10:10:00.000Z",
    expiresAt: null,
    readAt: null,
  },
  {
    id: "66b000000000000000000002",
    title: "Old reminder",
    body: "This reminder has ended.",
    deepLink: "/notes/65a000000000000000000002",
    itemId: "65a000000000000000000002",
    targetValid: true,
    createdAt: "2026-09-02T10:10:00.000Z",
    expiresAt: "2026-09-02T18:00:00.000Z",
    readAt: null,
  },
  {
    id: "66b000000000000000000003",
    title: "Removed item",
    body: "The target is no longer available.",
    deepLink: "/notes/65afffffffffffffffffffff",
    itemId: "65afffffffffffffffffffff",
    targetValid: false,
    createdAt: "2026-09-01T10:10:00.000Z",
    expiresAt: null,
    readAt: "2026-09-01T11:00:00.000Z",
  },
];

it("shows the unread badge and opens the inbox", async () => {
  const onPress = jest.fn();
  const view = await render(<NotificationBell unreadCount={7} onPress={onPress} />);
  expect(view.getByLabelText("Notifications, 7 unread")).toBeOnTheScreen();
  await userEvent.press(view.getByRole("button"));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it("keeps unread, expired, and invalid-link outcomes explicit", async () => {
  const onOpen = jest.fn();
  const onMarkRead = jest.fn(async () => undefined);
  const view = await render(
    <NotificationList
      notifications={notifications}
      onOpen={onOpen}
      onMarkRead={onMarkRead}
      onMarkAllRead={async () => undefined}
    />,
  );
  expect(view.getByText("Unread")).toBeOnTheScreen();
  expect(view.getByText("Expired")).toBeOnTheScreen();
  expect(view.getByText("Link unavailable")).toBeOnTheScreen();
  await userEvent.press(view.getByRole("button", { name: /Review requested/ }));
  expect(onMarkRead).toHaveBeenCalledWith(notifications[0]);
  expect(onOpen).toHaveBeenCalledWith("/notes/65a000000000000000000001");
});

it("keeps a failed read mutation from following the deep link", async () => {
  const onOpen = jest.fn();
  const view = await render(
    <NotificationList
      notifications={[notifications[0]!]}
      onOpen={onOpen}
      onMarkRead={async () => {
        throw new Error("offline");
      }}
      onMarkAllRead={async () => undefined}
    />,
  );
  await userEvent.press(view.getByRole("button", { name: /Review requested/ }));
  expect(onOpen).not.toHaveBeenCalled();
});
