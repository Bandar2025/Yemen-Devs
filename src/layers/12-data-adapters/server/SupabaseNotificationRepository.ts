// ==============================================================================
// Yemen Developers Community — Supabase Server Notification Repository (Layer 12 Server)
// Enforces RLS via user JWT client for reads/updates and parameterized queries.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateNotificationInput,
  NotificationItem,
  NotificationTargetType,
  NotificationType,
} from '../../08-domain';
import type { INotificationRepository } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

interface NotificationRow {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  actor_name: string;
  actor_username: string | null;
  type: NotificationType;
  title_ar: string;
  title_en: string;
  body_ar: string;
  body_en: string;
  target_type: NotificationTargetType;
  target_id: string;
  read_at: string | null;
  created_at: string;
}

export class SupabaseNotificationRepository implements INotificationRepository {
  private readonly url: string;
  private readonly anonKey: string;
  private readonly serviceClient: SupabaseClient;

  constructor(config: Pick<SupabaseAdapterConfig, 'url' | 'anonKey' | 'serviceRoleKey'>) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private createUserClient(accessToken?: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined,
    });
  }

  private toDomain(row: NotificationRow): NotificationItem {
    return {
      id: row.id,
      recipientId: row.recipient_id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      actorUsername: row.actor_username,
      type: row.type,
      titleAr: row.title_ar,
      titleEn: row.title_en,
      bodyAr: row.body_ar,
      bodyEn: row.body_en,
      targetType: row.target_type,
      targetId: row.target_id,
      readAt: row.read_at,
      createdAt: row.created_at,
      origin: 'supabase',
    };
  }

  async listForUser(userId: string, accessToken?: string): Promise<readonly NotificationItem[]> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('notifications')
      .select(
        'id, recipient_id, actor_id, actor_name, actor_username, type, title_ar, title_en, body_ar, body_en, target_type, target_id, read_at, created_at',
      )
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) {
      throw new Error('تعذر تحميل الإشعارات');
    }

    return ((data ?? []) as NotificationRow[]).map((row) => this.toDomain(row));
  }

  async markAsRead(
    userId: string,
    notificationId: string,
    accessToken?: string,
  ): Promise<NotificationItem | null> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId)
      .eq('recipient_id', userId)
      .select(
        'id, recipient_id, actor_id, actor_name, actor_username, type, title_ar, title_en, body_ar, body_en, target_type, target_id, read_at, created_at',
      )
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return this.toDomain(data as NotificationRow);
  }

  async markAllAsRead(
    userId: string,
    accessToken?: string,
  ): Promise<{ updatedCount: number }> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_id', userId)
      .is('read_at', null)
      .select('id');

    if (error) {
      throw new Error('تعذر تحديث حالة الإشعارات');
    }

    return { updatedCount: data?.length ?? 0 };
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
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    let recipientId = input.recipientId;
    if (!recipientId && input.recipientUsername) {
      const { data: profileRow } = await this.serviceClient
        .from('profiles')
        .select('id')
        .ilike('username', input.recipientUsername.trim().toLowerCase())
        .is('deleted_at', null)
        .maybeSingle();

      if (!profileRow?.id) {
        throw new Error('المستخدم المستلم غير موجود');
      }
      recipientId = profileRow.id as string;
    }

    if (!recipientId) {
      throw new Error('معرّف المستلم مطلوب');
    }

    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('notifications')
      .insert({
        recipient_id: recipientId,
        actor_id: actor.id,
        actor_name: actor.displayName,
        actor_username: actor.username ?? null,
        type: input.type,
        title_ar: input.titleAr,
        title_en: input.titleEn,
        body_ar: input.bodyAr,
        body_en: input.bodyEn,
        target_type: input.targetType,
        target_id: input.targetId,
      })
      .select(
        'id, recipient_id, actor_id, actor_name, actor_username, type, title_ar, title_en, body_ar, body_en, target_type, target_id, read_at, created_at',
      )
      .single();

    if (error || !data) {
      throw new Error('تعذر إنشاء الإشعار');
    }

    return this.toDomain(data as NotificationRow);
  }
}
