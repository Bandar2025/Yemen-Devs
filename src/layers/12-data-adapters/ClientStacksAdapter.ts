// ==============================================================================
// Yemen Developers Community — Client Stacks & Challenges Adapter (Layer 12)
// Calls Express BFF (/api/stacks & /api/challenges/progress) with HttpOnly cookies.
// ==============================================================================

import type {
  ChallengeProgressPayload,
  ChallengeProgressRecord,
  StackCreatePayload,
  TechStackItem,
} from '../08-domain';
import type {
  IChallengeProgressRepository,
  IStacksRepository,
} from '../11-repository-contracts';
import { AuthApiError } from './ClientAuthAdapter';

async function parseStacksJson<T>(res: Response): Promise<T> {
  let json: { ok?: boolean; data?: T; error?: string };
  try {
    json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
  } catch {
    throw new AuthApiError('استجابة غير صالحة من الخادم', res.status);
  }
  if (!res.ok || !json.ok) {
    throw new AuthApiError(json.error || 'تعذر مزامنة البيانات مع الخادم', res.status);
  }
  return json.data as T;
}

export class ClientStacksAdapter implements IStacksRepository, IChallengeProgressRepository {
  async listStacks(): Promise<readonly TechStackItem[]> {
    const res = await fetch('/api/stacks', { credentials: 'include' });
    const data = await parseStacksJson<{ items: readonly TechStackItem[] }>(res);
    return data.items;
  }

  async createStack(payload: StackCreatePayload): Promise<TechStackItem> {
    const res = await fetch('/api/stacks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseStacksJson<TechStackItem>(res);
  }

  async deleteStack(id: string): Promise<boolean> {
    const res = await fetch(`/api/stacks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
    });
    if (res.status === 404) return false;
    await parseStacksJson<{ deleted: boolean }>(res);
    return true;
  }

  async listProgress(): Promise<readonly ChallengeProgressRecord[]> {
    const res = await fetch('/api/challenges/progress', { credentials: 'include' });
    if (res.status === 401) return [];
    const data = await parseStacksJson<{ items: readonly ChallengeProgressRecord[] }>(res);
    return data.items;
  }

  async saveProgress(payload: ChallengeProgressPayload): Promise<ChallengeProgressRecord> {
    const res = await fetch('/api/challenges/progress', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });
    return parseStacksJson<ChallengeProgressRecord>(res);
  }
}

export class DemoStacksAdapter implements IStacksRepository, IChallengeProgressRepository {
  private stacks: TechStackItem[] = [
    {
      id: 'demo-stack-1',
      title: 'Modern Full-Stack React + Supabase',
      category: 'Full-Stack Web',
      description: 'React 19, Vite, TypeScript, Tailwind CSS, and Supabase RLS backend.',
      tools: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'PostgreSQL'],
      config: { region: 'eu-west-2', mode: 'production' },
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  ];

  private progress: ChallengeProgressRecord[] = [];

  async listStacks(): Promise<readonly TechStackItem[]> {
    return this.stacks;
  }

  async createStack(payload: StackCreatePayload): Promise<TechStackItem> {
    const created: TechStackItem = {
      id: `demo-stack-${Date.now()}`,
      title: payload.title,
      category: payload.category,
      description: payload.description,
      tools: payload.tools,
      config: payload.config ?? {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.stacks = [created, ...this.stacks];
    return created;
  }

  async deleteStack(id: string): Promise<boolean> {
    const prev = this.stacks.length;
    this.stacks = this.stacks.filter((s) => s.id !== id);
    return this.stacks.length < prev;
  }

  async listProgress(): Promise<readonly ChallengeProgressRecord[]> {
    return this.progress;
  }

  async saveProgress(payload: ChallengeProgressPayload): Promise<ChallengeProgressRecord> {
    const record: ChallengeProgressRecord = {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    this.progress = [record, ...this.progress.filter((p) => p.challengeId !== payload.challengeId)];
    return record;
  }
}
