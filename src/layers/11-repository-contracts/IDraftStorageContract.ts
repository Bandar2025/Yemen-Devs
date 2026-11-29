import type { BioDraft, StoredComposerDraft } from '../08-domain';

export interface IDraftStorageContract {
  loadDraft(): StoredComposerDraft | null;
  saveDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void;
  clearDraft(): void;
}

export interface IBioDraftStorageContract {
  loadBioDraft(): BioDraft | null;
  saveBioDraft(bio: string): void;
  clearBioDraft(): void;
}
