import type { CreateNotificationInput, NotificationItem } from '../08-domain';

export interface INotificationRepository {
  listForUser(userId: string, accessToken?: string): Promise<readonly NotificationItem[]>;
  markAsRead(
    userId: string,
    notificationId: string,
    accessToken?: string,
  ): Promise<NotificationItem | null>;
  markAllAsRead(userId: string, accessToken?: string): Promise<{ updatedCount: number }>;
  createNotification(
    actor: {
      readonly id: string;
      readonly displayName: string;
      readonly username?: string;
    },
    input: CreateNotificationInput,
    accessToken?: string,
  ): Promise<NotificationItem>;
}
