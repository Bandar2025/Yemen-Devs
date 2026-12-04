import {
  DemoAccessBoundaryAdapter,
  SupabaseAccessBoundaryAdapter,
} from './layers/06-auth-boundary';
import {
  AuthUseCases,
  CommunityUseCases,
  NotificationUseCases,
  ProfileUseCases,
} from './layers/07-application';
import {
  ClientAuthAdapter,
  ClientNotificationAdapter,
  ClientProfileRepository,
  DemoAuthAdapter,
  DemoCommunityAdapter,
  DemoNotificationAdapter,
  DemoProfileRepository,
} from './layers/12-data-adapters';
import {
  LocalStorageBioDraftAdapter,
  LocalStorageDraftAdapter,
  LocalStorageLabFavoritesAdapter,
} from './layers/13-persistence';

function getRuntimeEnv(): Record<string, string | undefined> {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  if (metaEnv) return metaEnv;
  if (typeof process !== 'undefined' && process.env) return process.env;
  return {};
}

export function getAppMode(): 'demo' | 'production' {
  const raw = getRuntimeEnv().VITE_APP_MODE;
  return raw === 'production' ? 'production' : 'demo';
}

export function assertClientEnvReady(): void {
  const mode = getAppMode();
  if (mode !== 'production') return;

  const env = getRuntimeEnv();
  const missing: string[] = [];
  if (!env.VITE_SUPABASE_URL) missing.push('VITE_SUPABASE_URL');
  if (!env.VITE_SUPABASE_ANON_KEY) missing.push('VITE_SUPABASE_ANON_KEY');

  if (missing.length > 0) {
    throw new Error(
      `Configuration Error: Missing required production client environment variables: ${missing.join(', ')}`,
    );
  }
}

export function createPhaseOneUseCases(authenticated = false): CommunityUseCases {
  const mode = getAppMode();
  return new CommunityUseCases({
    repository: new DemoCommunityAdapter(),
    draftStorage: new LocalStorageDraftAdapter(),
    labFavoritesStorage: new LocalStorageLabFavoritesAdapter(),
    accessBoundary:
      mode === 'production'
        ? new SupabaseAccessBoundaryAdapter(authenticated)
        : new DemoAccessBoundaryAdapter(),
  });
}

export function createAuthUseCases(): AuthUseCases {
  assertClientEnvReady();
  const useHttpClient = typeof window !== 'undefined';
  return new AuthUseCases({
    authContract: useHttpClient ? new ClientAuthAdapter() : new DemoAuthAdapter(),
  });
}

export function createProfileUseCases(): ProfileUseCases {
  assertClientEnvReady();
  const useHttpClient = typeof window !== 'undefined';
  return new ProfileUseCases({
    profileRepository: useHttpClient
      ? new ClientProfileRepository()
      : new DemoProfileRepository(),
    bioDraftStorage: new LocalStorageBioDraftAdapter(),
  });
}

export function createNotificationUseCases(): NotificationUseCases {
  assertClientEnvReady();
  const useHttpClient = typeof window !== 'undefined';
  return new NotificationUseCases({
    repository: useHttpClient
      ? new ClientNotificationAdapter()
      : new DemoNotificationAdapter(),
  });
}
