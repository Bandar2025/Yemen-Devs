import { safeStorage } from '../01-device-platform';
import type { BioDraft } from '../08-domain';
import type { IBioDraftStorageContract } from '../11-repository-contracts';

const BIO_DRAFT_KEY = 'ydc_phase2_profile_bio_draft_v1';

export class LocalStorageBioDraftAdapter implements IBioDraftStorageContract {
  loadBioDraft(): BioDraft | null {
    const raw = safeStorage.getItem(BIO_DRAFT_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<BioDraft>;
      if (typeof parsed.bio === 'string') {
        return {
          bio: parsed.bio,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  saveBioDraft(bio: string): void {
    const payload: BioDraft = {
      bio,
      updatedAt: new Date().toISOString(),
    };
    safeStorage.setItem(BIO_DRAFT_KEY, JSON.stringify(payload));
  }

  clearBioDraft(): void {
    safeStorage.removeItem(BIO_DRAFT_KEY);
  }
}
