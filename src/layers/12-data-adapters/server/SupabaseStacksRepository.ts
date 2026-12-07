// ==============================================================================
// Yemen Developers Community — Supabase Stacks & Challenge Repository (Layer 12 Server)
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ChallengeProgressPayload,
  ChallengeProgressRecord,
  StackCreatePayload,
  TechStackItem,
} from '../../08-domain';
import type {
  IChallengeProgressRepository,
  IStacksRepository,
} from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

interface StackRow {
  id: string;
  user_id: string | null;
  title: string;
  category: string;
  description: string | null;
  tools: unknown;
  config: unknown;
  created_at: string;
  updated_at: string;
}

interface ChallengeProgressRow {
  challenge_id: string;
  selected_index: number;
  is_correct: boolean;
  completed_date: string;
  updated_at: string;
}

export class SupabaseStacksRepository
  implements IStacksRepository, IChallengeProgressRepository
{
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

  private toDomain(row: StackRow): TechStackItem {
    return {
      id: row.id,
      userId: row.user_id ?? undefined,
      title: row.title,
      category: row.category,
      description: row.description ?? '',
      tools: Array.isArray(row.tools) ? (row.tools as string[]) : [],
      config: (row.config as Record<string, unknown>) ?? {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async listStacks(accessToken?: string): Promise<readonly TechStackItem[]> {
    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('stacks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }
    return (data as StackRow[]).map((row) => this.toDomain(row));
  }

  async createStack(payload: StackCreatePayload, accessToken?: string): Promise<TechStackItem> {
    if (!accessToken) {
      throw new Error('غير مصرح — يرجى تسجيل الدخول لحفظ البيئة في السحابة');
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) {
      throw new Error('تعذر التحقق من جلسة المستخدم');
    }

    const { data, error } = await client
      .from('stacks')
      .insert({
        user_id: userId,
        title: payload.title,
        category: payload.category,
        description: payload.description,
        tools: payload.tools,
        config: payload.config ?? {},
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('تعذر حفظ بيئة العمل في قاعدة البيانات');
    }

    return this.toDomain(data as StackRow);
  }

  async deleteStack(id: string, accessToken?: string): Promise<boolean> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }
    const client = this.createUserClient(accessToken);
    const { error } = await client.from('stacks').delete().eq('id', id);
    return !error;
  }

  async listProgress(accessToken?: string): Promise<readonly ChallengeProgressRecord[]> {
    if (!accessToken) return [];
    const client = this.createUserClient(accessToken);
    const { data, error } = await client
      .from('challenge_progress')
      .select('challenge_id,selected_index,is_correct,completed_date,updated_at')
      .order('updated_at', { ascending: false });

    if (error || !data) return [];
    return (data as ChallengeProgressRow[]).map((row) => ({
      challengeId: row.challenge_id,
      selectedIndex: row.selected_index,
      isCorrect: row.is_correct,
      completedDate: row.completed_date,
      updatedAt: row.updated_at,
    }));
  }

  async saveProgress(
    payload: ChallengeProgressPayload,
    accessToken?: string,
  ): Promise<ChallengeProgressRecord> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }
    const client = this.createUserClient(accessToken);
    const { data: userData } = await client.auth.getUser(accessToken);
    const userId = userData.user?.id;
    if (!userId) {
      throw new Error('تعذر التحقق من جلسة المستخدم');
    }

    const { data, error } = await client
      .from('challenge_progress')
      .upsert(
        {
          user_id: userId,
          challenge_id: payload.challengeId,
          selected_index: payload.selectedIndex,
          is_correct: payload.isCorrect,
          completed_date: payload.completedDate,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,challenge_id' },
      )
      .select('challenge_id,selected_index,is_correct,completed_date,updated_at')
      .single();

    if (error || !data) {
      throw new Error('تعذر مزامنة نتيجة التحدي مع Supabase');
    }

    const row = data as ChallengeProgressRow;
    return {
      challengeId: row.challenge_id,
      selectedIndex: row.selected_index,
      isCorrect: row.is_correct,
      completedDate: row.completed_date,
      updatedAt: row.updated_at,
    };
  }
}
