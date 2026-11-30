import type { CreateNotificationInput, NotificationItem } from '../08-domain';
import type { INotificationRepository } from '../11-repository-contracts';

export class DemoNotificationAdapter implements INotificationRepository {
  private readonly items: NotificationItem[] = [
    {
      id: 'demo-notif-1',
      recipientId: 'demo-user-1',
      actorId: 'member-demo-2',
      actorName: 'طارق الصنعاني',
      actorUsername: 'tariq_sanaa',
      type: 'comment',
      titleAr: 'تعليق جديد على منشورك',
      titleEn: 'New comment on your post',
      bodyAr: 'أضاف طارق تعليقًا حول بنية الطبقات وفصل المنطق التجاري.',
      bodyEn: 'Tariq commented on your clean architecture separation thread.',
      targetType: 'discussion',
      targetId: 'post-demo-1',
      readAt: null,
      createdAt: '2026-11-29T14:30:00.000Z',
      origin: 'demo-seed',
    },
    {
      id: 'demo-notif-2',
      recipientId: 'demo-user-1',
      actorId: 'member-demo-3',
      actorName: 'سارة باوزير',
      actorUsername: 'sara_aden',
      type: 'mention',
      titleAr: 'إشارة إليك في نقاش معماري',
      titleEn: 'Mentioned you in an architectural discussion',
      bodyAr: 'ذكرت @yemeni_dev في نقاش حول دعم RTL في مكونات التصميم.',
      bodyEn: 'Mentioned @yemeni_dev in the RTL Design Systems thread.',
      targetType: 'discussion',
      targetId: 'post-demo-2',
      readAt: null,
      createdAt: '2026-11-29T12:15:00.000Z',
      origin: 'demo-seed',
    },
  ];

  async listForUser(userId: string): Promise<readonly NotificationItem[]> {
    return this.items.filter((item) => item.recipientId === userId);
  }

  async markAsRead(userId: string, notificationId: string): Promise<NotificationItem | null> {
    const idx = this.items.findIndex(
      (item) => item.id === notificationId && item.recipientId === userId,
    );
    if (idx === -1) return null;
    const updated: NotificationItem = {
      ...this.items[idx],
      readAt: this.items[idx].readAt ?? new Date().toISOString(),
    };
    this.items[idx] = updated;
    return updated;
  }

  async markAllAsRead(userId: string): Promise<{ updatedCount: number }> {
    const now = new Date().toISOString();
    let updatedCount = 0;
    for (let i = 0; i < this.items.length; i += 1) {
      if (this.items[i].recipientId === userId && !this.items[i].readAt) {
        this.items[i] = { ...this.items[i], readAt: now };
        updatedCount += 1;
      }
    }
    return { updatedCount };
  }

  async createNotification(
    actor: {
      readonly id: string;
      readonly displayName: string;
      readonly username?: string;
    },
    input: CreateNotificationInput,
  ): Promise<NotificationItem> {
    const item: NotificationItem = {
      id: `demo-notif-${Date.now()}`,
      recipientId: input.recipientId ?? 'demo-user-1',
      actorId: actor.id,
      actorName: actor.displayName,
      actorUsername: actor.username ?? null,
      type: input.type,
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyEn: input.bodyEn,
      targetType: input.targetType,
      targetId: input.targetId,
      readAt: null,
      createdAt: new Date().toISOString(),
      origin: 'local-session',
    };
    this.items.unshift(item);
    return item;
  }
}
