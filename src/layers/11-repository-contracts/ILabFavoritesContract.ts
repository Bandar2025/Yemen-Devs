import type { LabToolId } from '../08-domain';

export interface ILabFavoritesContract {
  loadFavoriteToolIds(): readonly LabToolId[];
  saveFavoriteToolIds(ids: readonly LabToolId[]): void;
}
