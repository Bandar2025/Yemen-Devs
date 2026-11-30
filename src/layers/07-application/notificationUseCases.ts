import type {
  CreateNotificationInput,
  NotificationFilter,
  NotificationItem,
} from '../08-domain';
import { countUnreadNotifications, filterNotifications } from '../09-business-rules';
import { createNotificationSchema, notificationIdSchema } from '../10-validation';
import type { IAuditLoggerContract, INotificationRepository } from '../11-repository-contracts';

export interface NotificationUseCasesDeps {
  readonly repository: INotificationRepository;
  readonly auditLogger?: IAuditLoggerContract;
}

export class NotificationUseCases {
  private readonly repository: INotificationRepository;
  private readonly auditLogger?: IAuditLoggerContract;

  constructor(deps: NotificationUseCasesDeps) {
    this.repository = deps.repository;
    this.auditLogger = deps.auditLogger;
  }

  async listNotifications(
    userId: string,
    accessToken?: string,
  ): Promise<{
    readonly items: readonly NotificationItem[];
    readonly unreadCount: number;
  }> {
    const items = await this.repository.listForUser(userId, accessToken);
    return {
      items,
      unreadCount: countUnreadNotifications(items),
    };
  }

  async markAsRead(
    userId: string,
    notificationId: string,
    accessToken?: string,
  ): Promise<NotificationItem | null> {
    const parsed = notificationIdSchema.safeParse(notificationId);
    if (!parsed.success) {
      throw new Error('معرّف الإشعار غير صالح');
    }
    return this.repository.markAsRead(userId, parsed.data, accessToken);
  }

  async markAllAsRead(
    userId: string,
    accessToken?: string,
  ): Promise<{ updatedCount: number }> {
    return this.repository.markAllAsRead(userId, accessToken);
  }

  async createNotification(
    actor: {
      readonly id: string;
      readonly displayName: string;
      readonly username?: string;
    },
    input: CreateNotificationInput,
    accessToken?: string,
  ): Promise<NotificationItem> {
    const parsed = createNotificationSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات الإشعار غير صالحة');
    }

    const created = await this.repository.createNotification(actor, parsed.data, accessToken);
    if (this.auditLogger) {
      await this.auditLogger.recordEvent({
        actorId: actor.id,
        action: `notification.create.${parsed.data.type}`,
        targetType: parsed.data.targetType,
      });
    }
    return created;
  }

  filterItems(
    items: readonly NotificationItem[],
    filter: NotificationFilter,
  ): readonly NotificationItem[] {
    return filterNotifications(items, filter);
  }

  countUnread(items: readonly NotificationItem[]): number {
    return countUnreadNotifications(items);
  }
}
