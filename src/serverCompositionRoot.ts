import {
  AuthUseCases,
  NotificationUseCases,
  ProfileUseCases,
} from './layers/07-application';
import type {
  IAuditLoggerContract,
  IAuthContract,
  INotificationRepository,
  IProfileRepository,
} from './layers/11-repository-contracts';
import {
  InMemoryDemoAuthAdapter,
  SupabaseAuditLogger,
  SupabaseAuthAdapter,
  SupabaseNotificationRepository,
  SupabaseProfileRepository,
} from './layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from './layers/13-persistence';

export interface ServerContainer {
  readonly mode: 'demo' | 'production';
  readonly authContract: IAuthContract;
  readonly profileRepository: IProfileRepository;
  readonly notificationRepository: INotificationRepository;
  readonly auditLogger: IAuditLoggerContract;
  readonly authUseCases: AuthUseCases;
  readonly profileUseCases: ProfileUseCases;
  readonly notificationUseCases: NotificationUseCases;
  readonly demoAdapter?: InMemoryDemoAuthAdapter;
}

export function createServerContainer(): ServerContainer {
  const mode = process.env.VITE_APP_MODE === 'production' ? 'production' : 'demo';

  if (mode === 'production') {
    const url = process.env.VITE_SUPABASE_URL;
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const appUrl = (
      process.env.VITE_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : '') ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');

    const missing: string[] = [];
    if (!url) missing.push('VITE_SUPABASE_URL');
    if (!anonKey) missing.push('VITE_SUPABASE_ANON_KEY');
    if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');

    if (missing.length > 0) {
      throw new Error(
        `[Server Boot Error] VITE_APP_MODE="production" requires environment variables: ${missing.join(', ')}`,
      );
    }

    const authContract = new SupabaseAuthAdapter({
      url: url!,
      anonKey: anonKey!,
      serviceRoleKey: serviceRoleKey!,
      appUrl,
    });
    const profileRepository = new SupabaseProfileRepository({
      url: url!,
      anonKey: anonKey!,
      serviceRoleKey: serviceRoleKey!,
    });
    const auditLogger = new SupabaseAuditLogger({
      url: url!,
      serviceRoleKey: serviceRoleKey!,
    });
    const notificationRepository = new SupabaseNotificationRepository({
      url: url!,
      anonKey: anonKey!,
      serviceRoleKey: serviceRoleKey!,
    });

    return {
      mode,
      authContract,
      profileRepository,
      notificationRepository,
      auditLogger,
      authUseCases: new AuthUseCases({ authContract, auditLogger }),
      profileUseCases: new ProfileUseCases({
        profileRepository,
        bioDraftStorage: new LocalStorageBioDraftAdapter(),
        auditLogger,
      }),
      notificationUseCases: new NotificationUseCases({
        repository: notificationRepository,
        auditLogger,
      }),
    };
  }

  const demo = new InMemoryDemoAuthAdapter();
  return {
    mode,
    authContract: demo,
    profileRepository: demo,
    notificationRepository: demo,
    auditLogger: demo,
    authUseCases: new AuthUseCases({ authContract: demo, auditLogger: demo }),
    profileUseCases: new ProfileUseCases({
      profileRepository: demo,
      bioDraftStorage: new LocalStorageBioDraftAdapter(),
      auditLogger: demo,
    }),
    notificationUseCases: new NotificationUseCases({
      repository: demo,
      auditLogger: demo,
    }),
    demoAdapter: demo,
  };
}
