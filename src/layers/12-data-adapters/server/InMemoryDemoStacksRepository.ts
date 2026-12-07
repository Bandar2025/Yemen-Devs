// ==============================================================================
// Yemen Developers Community — In-Memory Demo Stacks & Challenge Repository (Layer 12 Server)
// ==============================================================================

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

export class InMemoryDemoStacksRepository
  implements IStacksRepository, IChallengeProgressRepository
{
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
    const item: TechStackItem = {
      id: `demo-stack-${Date.now()}`,
      title: payload.title,
      category: payload.category,
      description: payload.description,
      tools: payload.tools,
      config: payload.config ?? {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.stacks = [item, ...this.stacks];
    return item;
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
