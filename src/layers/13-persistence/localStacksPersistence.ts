import { safeStorage } from '../01-device-platform';
import type { ChallengeProgressRecord, TechStackItem } from '../08-domain';
import type { IGuestWorkspaceCache } from '../11-repository-contracts';

const GUEST_STACKS_KEY = 'ydc_guest_stacks_v1';
const CHALLENGE_PROGRESS_KEY = 'ydc_challenge_progress_v1';

const DEFAULT_GUEST_STACKS: readonly TechStackItem[] = [
  {
    id: 'guest-stack-default-1',
    title: 'Modern Full-Stack React + Supabase',
    category: 'Full-Stack Web',
    description: 'React 19, Vite, TypeScript, Tailwind CSS, and Supabase RLS backend.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'PostgreSQL'],
    config: { mode: 'guest-template' },
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

export class LocalStorageWorkspacePersistence implements IGuestWorkspaceCache {
  loadStacks(): readonly TechStackItem[] {
    const raw = safeStorage.getItem(GUEST_STACKS_KEY);
    if (!raw) return DEFAULT_GUEST_STACKS;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return DEFAULT_GUEST_STACKS;
      return parsed.filter(
        (item): item is TechStackItem =>
          Boolean(item && typeof item === 'object' && typeof (item as TechStackItem).id === 'string'),
      );
    } catch {
      return DEFAULT_GUEST_STACKS;
    }
  }

  saveStacks(items: readonly TechStackItem[]): void {
    safeStorage.setItem(GUEST_STACKS_KEY, JSON.stringify(items));
  }

  loadChallengeProgress(): readonly ChallengeProgressRecord[] {
    const raw = safeStorage.getItem(CHALLENGE_PROGRESS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is ChallengeProgressRecord =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as ChallengeProgressRecord).challengeId === 'string',
          ),
      );
    } catch {
      return [];
    }
  }

  saveChallengeProgress(items: readonly ChallengeProgressRecord[]): void {
    safeStorage.setItem(CHALLENGE_PROGRESS_KEY, JSON.stringify(items));
  }
}
