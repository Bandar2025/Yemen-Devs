import { safeStorage } from '../01-device-platform';
import type { LabToolId } from '../08-domain';
import type { ILabFavoritesContract } from '../11-repository-contracts';

const LAB_FAVORITES_KEY = 'ydc_lab_favorites_v1';

export class LocalStorageLabFavoritesAdapter implements ILabFavoritesContract {
  loadFavoriteToolIds(): readonly LabToolId[] {
    const raw = safeStorage.getItem(LAB_FAVORITES_KEY);
    if (!raw) return ['json-formatter', 'regex-tester', 'http-tester', 'jwt-decoder'];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is LabToolId => typeof item === 'string');
    } catch {
      return [];
    }
  }

  saveFavoriteToolIds(ids: readonly LabToolId[]): void {
    safeStorage.setItem(LAB_FAVORITES_KEY, JSON.stringify([...new Set(ids)]));
  }
}
