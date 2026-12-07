// ==============================================================================
// Yemen Developers Community — Tech Stacks & Daily Challenge Types (Layer 08)
// ==============================================================================

export interface TechStackItem {
  readonly id: string;
  readonly userId?: string;
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly tools: readonly string[];
  readonly config: Record<string, unknown>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface StackCreatePayload {
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly tools: readonly string[];
  readonly config?: Record<string, unknown>;
}

export interface ChallengeProgressRecord {
  readonly challengeId: string;
  readonly selectedIndex: number;
  readonly isCorrect: boolean;
  readonly completedDate: string; // YYYY-MM-DD in user's local timezone
  readonly updatedAt: string;
}

export interface ChallengeProgressPayload {
  readonly challengeId: string;
  readonly selectedIndex: number;
  readonly isCorrect: boolean;
  readonly completedDate: string;
}

export type PersistenceSource = 'supabase' | 'local';

/**
 * Pure helper computing the user's local YYYY-MM-DD calendar key without DOM globals.
 */
export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministic daily challenge index from local date key (YYYY-MM-DD).
 */
export function pickDailyChallengeIndex(totalCount: number, localDateKey: string = getLocalDateKey()): number {
  if (totalCount <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < localDateKey.length; i += 1) {
    hash = (hash * 31 + localDateKey.charCodeAt(i)) >>> 0;
  }
  return hash % totalCount;
}
