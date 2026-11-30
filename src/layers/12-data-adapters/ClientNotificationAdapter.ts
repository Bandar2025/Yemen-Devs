// ==============================================================================
// Yemen Developers Community — Client Notification Adapter (Layer 12)
// Calls Express BFF API endpoints (/api/notifications/*) using HttpOnly cookies.
// ==============================================================================

import type { CreateNotificationInput, NotificationItem } from '../08-domain';
import type { INotificationRepository } from '../11-repository-contracts';
import { AuthApiError } from './ClientAuthAdapter';

async function parseNotificationJson<T>(res: Response): Promise<T> {
  let json: { ok?: boolean; data?: T; error?: string };
  try {
    json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
  } catch {
    throw new AuthApiError('استجابة غير صالحة من خادم الإشعارات', res.status);
  }
  if (!res.ok || !json.ok) {
    throw new AuthApiError(json.error || 'تعذر تحميل الإشعارات', res.status);
  }
  return json.data as T;
}

export class ClientNotificationAdapter implements INotificationRepository {
  async listForUser(_userId: string): Promise<readonly NotificationItem[]> {
    const res = await fetch('/api/notifications', {
      credentials: 'include',
    });
    const data = await parseNotificationJson<{ items: readonly NotificationItem[] }>(res);
    return data.items;
  }

  async markAsRead(_userId: string, notificationId: string): Promise<NotificationItem | null> {
    const res = await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    });
    if (res.status === 404) return null;
    return parseNotificationJson<NotificationItem>(res);
  }

  async markAllAsRead(_userId: string): Promise<{ updatedCount: number }> {
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    });
    return parseNotificationJson<{ updatedCount: number }>(res);
  }

  async createNotification(
    _actor: {
      readonly id: string;
      readonly displayName: string;
      readonly username?: string;
    },
    input: CreateNotificationInput,
  ): Promise<NotificationItem> {
    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(input),
    });
    return parseNotificationJson<NotificationItem>(res);
  }
}
