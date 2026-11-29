import { safeStorage } from '../01-device-platform';
import type { StoredComposerDraft } from '../08-domain';
import type { IDraftStorageContract } from '../11-repository-contracts';

const COMPOSER_DRAFT_KEY = 'ydc_phase1_composer_draft_v1';

export class LocalStorageDraftAdapter implements IDraftStorageContract {
  loadDraft(): StoredComposerDraft | null {
    const raw = safeStorage.getItem(COMPOSER_DRAFT_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredComposerDraft>;
      if (
        typeof parsed.title === 'string' &&
        typeof parsed.body === 'string' &&
        typeof parsed.tagsRaw === 'string' &&
        (parsed.kind === 'feed' || parsed.kind === 'discussion' || parsed.kind === 'question')
      ) {
        return {
          kind: parsed.kind,
          title: parsed.title,
          body: parsed.body,
          tagsRaw: parsed.tagsRaw,
          environmentStack:
            typeof parsed.environmentStack === 'string' ? parsed.environmentStack : undefined,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  saveDraft(draft: Omit<StoredComposerDraft, 'updatedAt'>): void {
    const payload: StoredComposerDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    safeStorage.setItem(COMPOSER_DRAFT_KEY, JSON.stringify(payload));
  }

  clearDraft(): void {
    safeStorage.removeItem(COMPOSER_DRAFT_KEY);
  }
}
