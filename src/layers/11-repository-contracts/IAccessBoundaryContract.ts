import type { AccessBoundaryState } from '../08-domain';

export interface IAccessBoundaryContract {
  getAccessBoundary(previewProfileId: string): AccessBoundaryState;
}
