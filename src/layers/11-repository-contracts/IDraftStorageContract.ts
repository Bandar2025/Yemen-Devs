import type { StoredComposerDraft } from '../08-domain';

export interface IDraftStorageContract {
  loadDraft(): StoredComposerDraft | null;
  saveDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void;
  clearDraft(): void;
}
