// ==============================================================================
// Yemen Developers Community — Workspace Stacks & Challenge Contracts (Layer 11)
// ==============================================================================

import type {
  ChallengeProgressPayload,
  ChallengeProgressRecord,
  StackCreatePayload,
  TechStackItem,
} from '../08-domain';

export interface IStacksRepository {
  listStacks(accessToken?: string): Promise<readonly TechStackItem[]>;
  createStack(payload: StackCreatePayload, accessToken?: string): Promise<TechStackItem>;
  deleteStack(id: string, accessToken?: string): Promise<boolean>;
}

export interface IChallengeProgressRepository {
  listProgress(accessToken?: string): Promise<readonly ChallengeProgressRecord[]>;
  saveProgress(
    payload: ChallengeProgressPayload,
    accessToken?: string,
  ): Promise<ChallengeProgressRecord>;
}

export interface IGuestWorkspaceCache {
  loadStacks(): readonly TechStackItem[];
  saveStacks(items: readonly TechStackItem[]): void;
  loadChallengeProgress(): readonly ChallengeProgressRecord[];
  saveChallengeProgress(items: readonly ChallengeProgressRecord[]): void;
}
