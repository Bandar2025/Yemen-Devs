import {
  AdminUseCases,
  AuthUseCases,
  ForumUseCases,
  NotificationUseCases,
  ProfileUseCases,
  StacksUseCases,
} from './layers/07-application';
import type {
  IAdminRepository,
  IAuditLoggerContract,
  IAuthContract,
  IChallengeProgressRepository,
  ICommentContract,
  INotificationRepository,
  IPostContract,
  IProfileRepository,
  IReactionContract,
  IStacksRepository,
} from './layers/11-repository-contracts';
import {
  InMemoryDemoAdminRepository,
  InMemoryDemoAuthAdapter,
  InMemoryDemoForumRepository,
  InMemoryDemoStacksRepository,
  SupabaseAdminRepository,
  SupabaseAuditLogger,
  SupabaseAuthAdapter,
  SupabaseCommentRepository,
  SupabaseNotificationRepository,
  SupabasePostRepository,
  SupabaseProfileRepository,
  SupabaseReactionRepository,
  SupabaseStacksRepository,
} from './layers/12-data-adapters/server';
import { LocalStorageBioDraftAdapter } from './layers/13-persistence';

export interface ServerContainer {
  readonly mode: 'demo' | 'production';
  readonly authContract: IAuthContract;
  readonly profileRepository: IProfileRepository;
  readonly notificationRepository: INotificationRepository;
  readonly stacksRepository: IStacksRepository;
  readonly challengeRepository: IChallengeProgressRepository;
  readonly adminRepository: IAdminRepository;
  readonly postRepository: IPostContract;
  readonly commentRepository: ICommentContract;
  readonly reactionRepository: IReactionContract;
  readonly auditLogger: IAuditLoggerContract;
  readonly authUseCases: AuthUseCases;
  readonly profileUseCases: ProfileUseCases;
  readonly notificationUseCases: NotificationUseCases;
  readonly stacksUseCases: StacksUseCases;
  readonly adminUseCases: AdminUseCases;
  readonly forumUseCases: ForumUseCases;
  readonly demoAdapter?: InMemoryDemoAuthAdapter;
}

export interface SupabaseServerCredentials {
  url?: string;
  anonKey?: string;
  serviceRoleKey?: string;
  appUrl: string;
}

export function resolveSupabaseServerCredentials(): SupabaseServerCredentials {
  const rawUrl =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const url = rawUrl
    ? rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')
    : undefined;

  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_KEY
  )?.trim();

  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    anonKey
  )?.trim();

  const appUrl = (
    process.env.VITE_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');

  return { url, anonKey, serviceRoleKey, appUrl };
}

export function createServerContainer(): ServerContainer {
  const credentials = resolveSupabaseServerCredentials();
  const requestedMode = process.env.VITE_APP_MODE || process.env.NODE_ENV;

  const hasSupabase = Boolean(credentials.url && credentials.anonKey);

  if (hasSupabase) {
    try {
      const authContract = new SupabaseAuthAdapter({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey!,
        appUrl: credentials.appUrl,
      });
      const profileRepository = new SupabaseProfileRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey!,
      });
      const auditLogger = new SupabaseAuditLogger({
        url: credentials.url!,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey!,
      });
      const notificationRepository = new SupabaseNotificationRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey!,
      });
      const stacksRepo = new SupabaseStacksRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
      });
      const adminRepository = new SupabaseAdminRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
        serviceRoleKey: credentials.serviceRoleKey || credentials.anonKey!,
      });
      const postRepository = new SupabasePostRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
      });
      const commentRepository = new SupabaseCommentRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
      });
      const reactionRepository = new SupabaseReactionRepository({
        url: credentials.url!,
        anonKey: credentials.anonKey!,
      });

      return {
        mode: 'production',
        authContract,
        profileRepository,
        notificationRepository,
        stacksRepository: stacksRepo,
        challengeRepository: stacksRepo,
        adminRepository,
        postRepository,
        commentRepository,
        reactionRepository,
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
        stacksUseCases: new StacksUseCases({
          stacksRepository: stacksRepo,
          challengeRepository: stacksRepo,
        }),
        adminUseCases: new AdminUseCases({
          repository: adminRepository,
          auditLogger,
        }),
        forumUseCases: new ForumUseCases({
          postRepository,
          commentRepository,
          reactionRepository,
        }),
      };
    } catch (err) {
      console.error(
        '[Server Boot Error] Failed to initialize Supabase adapters. Falling back to Demo mode to prevent 500 crash:',
        err,
      );
    }
  } else if (requestedMode === 'production') {
    console.warn(
      '[Server Boot Warning] Supabase credentials (SUPABASE_URL and SUPABASE_ANON_KEY) are not set. Starting in Demo mode to keep server functional.',
    );
  }

  // Graceful fallback to demo mode
  const demo = new InMemoryDemoAuthAdapter();
  const demoStacks = new InMemoryDemoStacksRepository();
  const demoAdmin = new InMemoryDemoAdminRepository(demo);
  const demoForum = new InMemoryDemoForumRepository(demo);
  return {
    mode: 'demo',
    authContract: demo,
    profileRepository: demo,
    notificationRepository: demo,
    stacksRepository: demoStacks,
    challengeRepository: demoStacks,
    adminRepository: demoAdmin,
    postRepository: demoForum,
    commentRepository: demoForum,
    reactionRepository: demoForum,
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
    stacksUseCases: new StacksUseCases({
      stacksRepository: demoStacks,
      challengeRepository: demoStacks,
    }),
    adminUseCases: new AdminUseCases({
      repository: demoAdmin,
      auditLogger: demo,
    }),
    forumUseCases: new ForumUseCases({
      postRepository: demoForum,
      commentRepository: demoForum,
      reactionRepository: demoForum,
    }),
    demoAdapter: demo,
  };
}
