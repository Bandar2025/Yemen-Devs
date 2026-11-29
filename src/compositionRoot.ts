import { DemoAccessBoundaryAdapter } from './layers/06-auth-boundary';
import { CommunityUseCases } from './layers/07-application';
import { DemoCommunityAdapter } from './layers/12-data-adapters';
import { LocalStorageDraftAdapter } from './layers/13-persistence';

export function createPhaseOneUseCases(): CommunityUseCases {
  return new CommunityUseCases({
    repository: new DemoCommunityAdapter(),
    draftStorage: new LocalStorageDraftAdapter(),
    accessBoundary: new DemoAccessBoundaryAdapter(),
  });
}
