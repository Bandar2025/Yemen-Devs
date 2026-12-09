// ==============================================================================
// Yemen Developers Community — Supabase Reaction Repository (Layer 12 Server)
// Enforces PostgreSQL RLS via caller JWT (profile_id = auth.uid()).
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ReactionKind,
  ReactionToggleResult,
  ToggleReactionPayload,
} from '../../08-domain';
import type { IReactionContract } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class SupabaseReactionRepository implements IReactionContract {
  private readonly url: string;
  private readonly anonKey: string;

  constructor(config: Pick<SupabaseAdapterConfig, 'url' | 'anonKey'>) {
    this.url = config.url;
    this.anonKey = config.anonKey;
  }

  private createUserClient(accessToken?: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined,
    });
  }

  private async resolveUserId(client: SupabaseClient, accessToken?: string): Promise<string> {
    if (!accessToken) {
      throw new Error('يرجى تسجيل الدخول لتسجيل التفاعل.');
    }
    const { data } = await client.auth.getUser(accessToken);
    const userId = data.user?.id;
    if (!userId) {
      throw new Error('تعذر التحقق من جلسة المستخدم.');
    }
    return userId;
  }

  async addReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    if (!UUID_REGEX.test(payload.targetId)) {
      throw new Error('معرّف العنصر غير صالح لتسجيل التفاعل.');
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);

    const { error } = await client.from('reactions').upsert(
      {
        profile_id: userId,
        target_type: payload.targetType,
        target_id: payload.targetId,
        kind: payload.kind,
      },
      { onConflict: 'profile_id,target_type,target_id,kind', ignoreDuplicates: true },
    );

    if (error) {
      throw new Error('تعذر حفظ التفاعل.');
    }

    return {
      active: true,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind,
    };
  }

  async removeReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    if (!UUID_REGEX.test(payload.targetId)) {
      throw new Error('معرّف العنصر غير صالح لإزالة التفاعل.');
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);

    const { error } = await client
      .from('reactions')
      .delete()
      .eq('profile_id', userId)
      .eq('target_type', payload.targetType)
      .eq('target_id', payload.targetId)
      .eq('kind', payload.kind);

    if (error) {
      throw new Error('تعذر إزالة التفاعل.');
    }

    return {
      active: false,
      targetType: payload.targetType,
      targetId: payload.targetId,
      kind: payload.kind,
    };
  }

  async toggleReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    if (!UUID_REGEX.test(payload.targetId)) {
      throw new Error('معرّف العنصر غير صالح.');
    }
    const client = this.createUserClient(accessToken);
    const userId = await this.resolveUserId(client, accessToken);

    const { data } = await client
      .from('reactions')
      .select('id')
      .eq('profile_id', userId)
      .eq('target_type', payload.targetType)
      .eq('target_id', payload.targetId)
      .eq('kind', payload.kind)
      .maybeSingle();

    if (data) {
      return this.removeReaction(payload, accessToken);
    }
    return this.addReaction(payload, accessToken);
  }

  async listUserReactionIds(
    kind: ReactionKind,
    accessToken?: string,
  ): Promise<readonly string[]> {
    if (!accessToken) return [];
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) return [];

    const { data } = await client
      .from('reactions')
      .select('target_id')
      .eq('profile_id', userId)
      .eq('kind', kind);

    return ((data ?? []) as Array<{ target_id: string }>).map((r) => r.target_id);
  }
}
