import { AppError } from "../errors/app-error.js";
import type { NotificationRepository } from "./repository.js";
import type { CreateNotificationInput, ListNotificationsQuery } from "./schema.js";

export function createNotificationService(repository: NotificationRepository) {
  return {
    list(query: ListNotificationsQuery) { return repository.list(query); },
    create(input: CreateNotificationInput) { return repository.create(input); },
    async markRead(id: string) {
      const notification = await repository.markRead(id);
      if (!notification) throw AppError.notificationNotFound();
      return notification;
    },
    async markAllRead() { return { markedRead: await repository.markAllRead() }; },
  };
}

export type NotificationService = ReturnType<typeof createNotificationService>;
