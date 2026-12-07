// ==============================================================================
// Yemen Developers Community — Workspace Stacks & Challenge Use Cases (Layer 07)
// Pure application orchestration strictly isolated from browser/DOM globals.
// ==============================================================================

import type {
  ChallengeProgressPayload,
  ChallengeProgressRecord,
  PersistenceSource,
  StackCreatePayload,
  TechStackItem,
} from '../08-domain';
import { challengeProgressSchema, stackCreateSchema } from '../10-validation';
import type {
  IChallengeProgressRepository,
  IGuestWorkspaceCache,
  IStacksRepository,
} from '../11-repository-contracts';

export interface StacksUseCasesDeps {
  readonly stacksRepository: IStacksRepository;
  readonly challengeRepository: IChallengeProgressRepository;
  readonly guestCache?: IGuestWorkspaceCache;
}

export class StacksUseCases {
  private readonly stacksRepository: IStacksRepository;
  private readonly challengeRepository: IChallengeProgressRepository;
  private readonly guestCache?: IGuestWorkspaceCache;

  constructor(deps: StacksUseCasesDeps) {
    this.stacksRepository = deps.stacksRepository;
    this.challengeRepository = deps.challengeRepository;
    this.guestCache = deps.guestCache;
  }

  async listStacks(
    accessToken?: string,
  ): Promise<{ readonly items: readonly TechStackItem[]; readonly source: PersistenceSource }> {
    try {
      const items = await this.stacksRepository.listStacks(accessToken);
      if (this.guestCache && items.length > 0) {
        this.guestCache.saveStacks(items);
      }
      return { items, source: 'supabase' };
    } catch {
      const cached = this.guestCache ? this.guestCache.loadStacks() : [];
      return { items: cached, source: 'local' };
    }
  }

  async createStack(
    input: StackCreatePayload,
    opts?: { readonly accessToken?: string; readonly authenticated?: boolean },
  ): Promise<{ readonly item: TechStackItem; readonly source: PersistenceSource }> {
    const parsed = stackCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات بيئة العمل غير صالحة');
    }

    if (opts?.authenticated === false) {
      const localItem: TechStackItem = {
        id: `local-stack-${Date.now()}`,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        tools: parsed.data.tools,
        config: parsed.data.config,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (this.guestCache) {
        const existing = this.guestCache.loadStacks();
        this.guestCache.saveStacks([localItem, ...existing]);
      }
      return { item: localItem, source: 'local' };
    }

    try {
      const created = await this.stacksRepository.createStack(parsed.data, opts?.accessToken);
      if (this.guestCache) {
        const existing = this.guestCache.loadStacks().filter((s) => s.id !== created.id);
        this.guestCache.saveStacks([created, ...existing]);
      }
      return { item: created, source: 'supabase' };
    } catch (err) {
      // Fallback to guest cache only when explicitly unauthenticated or network error
      if (this.guestCache) {
        const localItem: TechStackItem = {
          id: `local-stack-${Date.now()}`,
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          tools: parsed.data.tools,
          config: parsed.data.config,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const existing = this.guestCache.loadStacks();
        this.guestCache.saveStacks([localItem, ...existing]);
        return { item: localItem, source: 'local' };
      }
      throw err;
    }
  }

  async deleteStack(
    id: string,
    opts?: { readonly accessToken?: string; readonly authenticated?: boolean },
  ): Promise<{ readonly deleted: boolean; readonly source: PersistenceSource }> {
    const cleanId = id.trim();
    if (!cleanId) return { deleted: false, source: 'local' };

    if (this.guestCache) {
      const existing = this.guestCache.loadStacks();
      this.guestCache.saveStacks(existing.filter((item) => item.id !== cleanId));
    }

    if (opts?.authenticated === false || cleanId.startsWith('local-stack-') || cleanId.startsWith('guest-stack-')) {
      return { deleted: true, source: 'local' };
    }

    try {
      const ok = await this.stacksRepository.deleteStack(cleanId, opts?.accessToken);
      return { deleted: ok, source: 'supabase' };
    } catch {
      return { deleted: true, source: 'local' };
    }
  }

  async listChallengeProgress(
    accessToken?: string,
  ): Promise<{ readonly items: readonly ChallengeProgressRecord[]; readonly source: PersistenceSource }> {
    try {
      const remote = await this.challengeRepository.listProgress(accessToken);
      if (this.guestCache) {
        const local = this.guestCache.loadChallengeProgress();
        const mergedMap = new Map<string, ChallengeProgressRecord>();
        for (const item of local) mergedMap.set(item.challengeId, item);
        for (const item of remote) mergedMap.set(item.challengeId, item);
        const merged = [...mergedMap.values()];
        this.guestCache.saveChallengeProgress(merged);
        return { items: merged, source: remote.length > 0 ? 'supabase' : 'local' };
      }
      return { items: remote, source: 'supabase' };
    } catch {
      const cached = this.guestCache ? this.guestCache.loadChallengeProgress() : [];
      return { items: cached, source: 'local' };
    }
  }

  async saveChallengeProgress(
    payload: ChallengeProgressPayload,
    opts?: { readonly accessToken?: string; readonly authenticated?: boolean },
  ): Promise<{ readonly record: ChallengeProgressRecord; readonly source: PersistenceSource }> {
    const parsed = challengeProgressSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات التحدي غير صالحة');
    }

    const fallbackRecord: ChallengeProgressRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };

    const persistLocal = (rec: ChallengeProgressRecord) => {
      if (!this.guestCache) return;
      const existing = this.guestCache
        .loadChallengeProgress()
        .filter((item) => item.challengeId !== rec.challengeId);
      this.guestCache.saveChallengeProgress([rec, ...existing]);
    };

    if (opts?.authenticated === false) {
      persistLocal(fallbackRecord);
      return { record: fallbackRecord, source: 'local' };
    }

    try {
      const saved = await this.challengeRepository.saveProgress(parsed.data, opts?.accessToken);
      persistLocal(saved);
      return { record: saved, source: 'supabase' };
    } catch {
      persistLocal(fallbackRecord);
      return { record: fallbackRecord, source: 'local' };
    }
  }
}
