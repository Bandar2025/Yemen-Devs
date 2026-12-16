import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  createAdminUseCases,
  createAuthUseCases,
  createForumUseCases,
  createNotificationUseCases,
  createPhaseOneUseCases,
  createProfileUseCases,
  createStacksUseCases,
  getAppMode,
} from './compositionRoot';
import { AppShell, HomeFeedPage, LaunchScreen, useDocumentSeo } from './layers/02-presentation';
import { SkeletonBlock } from './layers/03-design-system';
import {
  AuthProvider,
  CommunityProvider,
  NotificationProvider,
  useAuth,
  useCommunityState,
} from './layers/04-ui-state';
import { matchStandalonePath, useAppRouter, type StandaloneRouteMatch } from './layers/05-routing';
import type { RouteId } from './layers/08-domain';

const DiscussionsPage = lazy(() =>
  import('./layers/02-presentation/pages/DiscussionsPage').then((m) => ({
    default: m.DiscussionsPage,
  })),
);
const QuestionsPage = lazy(() =>
  import('./layers/02-presentation/pages/QuestionsPage').then((m) => ({
    default: m.QuestionsPage,
  })),
);
const ProjectsPage = lazy(() =>
  import('./layers/02-presentation/pages/ProjectsPage').then((m) => ({
    default: m.ProjectsPage,
  })),
);
const ToolsPage = lazy(() =>
  import('./layers/02-presentation/pages/ToolsPage').then((m) => ({
    default: m.ToolsPage,
  })),
);
const DevLabPage = lazy(() =>
  import('./layers/02-presentation/pages/lab/DevLabPage').then((m) => ({
    default: m.DevLabPage,
  })),
);
const AiUpdatesPage = lazy(() =>
  import('./layers/02-presentation/pages/AiUpdatesPage').then((m) => ({
    default: m.AiUpdatesPage,
  })),
);
const AiMentorPage = lazy(() =>
  import('./layers/02-presentation/pages/ai/AiMentorPage').then((m) => ({
    default: m.AiMentorPage,
  })),
);
const GroupsPage = lazy(() =>
  import('./layers/02-presentation/pages/GroupsPage').then((m) => ({
    default: m.GroupsPage,
  })),
);
const LearningPage = lazy(() =>
  import('./layers/02-presentation/pages/LearningPage').then((m) => ({
    default: m.LearningPage,
  })),
);
const WorkspaceStacksPage = lazy(() =>
  import('./layers/02-presentation/pages/stacks/WorkspaceStacksPage').then((m) => ({
    default: m.WorkspaceStacksPage,
  })),
);
const MembersPage = lazy(() =>
  import('./layers/02-presentation/pages/MembersPage').then((m) => ({
    default: m.MembersPage,
  })),
);
const ProfilePage = lazy(() =>
  import('./layers/02-presentation/pages/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
);

// Phase 2 lazy-loaded auth & profile pages
const LoginPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/LoginPage').then((m) => ({
    default: m.LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  })),
);
const VerifyEmailPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/VerifyEmailPage').then((m) => ({
    default: m.VerifyEmailPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const PublicProfilePage = lazy(() =>
  import('./layers/02-presentation/pages/profile/PublicProfilePage').then((m) => ({
    default: m.PublicProfilePage,
  })),
);
const ProfileSettingsPage = lazy(() =>
  import('./layers/02-presentation/pages/profile/ProfileSettingsPage').then((m) => ({
    default: m.ProfileSettingsPage,
  })),
);
const AccountSettingsPage = lazy(() =>
  import('./layers/02-presentation/pages/profile/AccountSettingsPage').then((m) => ({
    default: m.AccountSettingsPage,
  })),
);
const AuthCallbackPage = lazy(() =>
  import('./layers/02-presentation/pages/auth/AuthCallbackPage').then((m) => ({
    default: m.AuthCallbackPage,
  })),
);
const PostDetailPage = lazy(() =>
  import('./layers/02-presentation/pages/PostDetailPage').then((m) => ({
    default: m.PostDetailPage,
  })),
);

// Phase D1 lazy-loaded Admin Console pages (default exports)
const AdminDashboardPage = lazy(
  () => import('./layers/02-presentation/pages/admin/AdminDashboardPage'),
);
const AdminUsersPage = lazy(() => import('./layers/02-presentation/pages/admin/AdminUsersPage'));
const AdminReportsPage = lazy(
  () => import('./layers/02-presentation/pages/admin/AdminReportsPage'),
);
const AdminContentPage = lazy(
  () => import('./layers/02-presentation/pages/admin/AdminContentPage'),
);
const AdminAuditPage = lazy(() => import('./layers/02-presentation/pages/admin/AdminAuditPage'));

interface RouteErrorBoundaryProps {
  readonly isRtl: boolean;
  readonly resetKey: string;
  readonly onGoHome: () => void;
  readonly children: React.ReactNode;
}

interface RouteErrorBoundaryState {
  readonly hasError: boolean;
}

class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      const { isRtl, onGoHome } = this.props;
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-6 text-center space-y-4">
            <h2 className="text-lg font-bold text-[var(--ydc-text)]">
              {isRtl ? 'تعذر تحميل هذه الصفحة' : 'Failed to load this view'}
            </h2>
            <p className="text-xs text-[var(--ydc-text-secondary)]">
              {isRtl
                ? 'حدث خطأ غير متوقع أثناء تحميل الوحدة البرمجية. يمكنك المحاولة مرة أخرى أو العودة للرئيسية.'
                : 'An unexpected error occurred while loading this route.'}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                onGoHome();
              }}
              className="px-4 py-2 rounded-xl bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] text-xs font-semibold cursor-pointer"
            >
              {isRtl ? 'العودة للرئيسية' : 'Return Home'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppContent: React.FC<{
  readonly adminUseCases: ReturnType<typeof createAdminUseCases>;
}> = ({ adminUseCases }) => {
  const { currentRoute, standaloneRoute, navigate, navigateToPath } = useAppRouter();
  const { isRtl } = useCommunityState();
  const [composerSignal, setComposerSignal] = useState(0);
  const [launchOpen, setLaunchOpen] = useState(true);

  const effectiveStandaloneRoute = useMemo<StandaloneRouteMatch | null>(() => {
    if (standaloneRoute) return standaloneRoute;
    if (typeof window === 'undefined' || window.location.pathname !== '/') {
      return null;
    }
    const search = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hash = new URLSearchParams(hashRaw);

    const type = search.get('type') ?? hash.get('type');
    if (type === 'recovery') {
      return matchStandalonePath('/reset-password');
    }
    if (type === 'signup' || type === 'email' || search.has('token_hash')) {
      return matchStandalonePath('/verify-email');
    }
    if (
      search.has('code') ||
      hash.has('access_token') ||
      search.has('error_description') ||
      hash.has('error_description')
    ) {
      return matchStandalonePath('/auth/callback');
    }
    return null;
  }, [standaloneRoute]);

  const activeSeoRoute = effectiveStandaloneRoute ?? currentRoute;
  useDocumentSeo({
    title:
      activeSeoRoute.id === 'home'
        ? 'Yemen Devs — ملتقى مبرمجي اليمن'
        : isRtl
          ? activeSeoRoute.labelAr
          : activeSeoRoute.labelEn,
    description: isRtl ? activeSeoRoute.descriptionAr : activeSeoRoute.descriptionEn,
    path: activeSeoRoute.path,
  });

  const handleFinishLaunch = () => {
    setLaunchOpen(false);
  };

  const handleCreateNew = () => {
    navigate('home');
    setComposerSignal((prev) => prev + 1);
  };

  const renderStandalone = (route: StandaloneRouteMatch) => {
    switch (route.id) {
      case 'login':
        return <LoginPage onNavigatePath={navigateToPath} />;
      case 'register':
        return <RegisterPage onNavigatePath={navigateToPath} />;
      case 'verify-email':
        return <VerifyEmailPage onNavigatePath={navigateToPath} />;
      case 'forgot-password':
        return <ForgotPasswordPage onNavigatePath={navigateToPath} />;
      case 'reset-password':
        return <ResetPasswordPage onNavigatePath={navigateToPath} />;
      case 'public-profile':
        return (
          <PublicProfilePage
            username={route.params.username || ''}
            onNavigatePath={navigateToPath}
          />
        );
      case 'post-detail':
        return (
          <PostDetailPage
            postId={route.params.postId || ''}
            onNavigate={navigate}
            onNavigatePath={navigateToPath}
          />
        );
      case 'settings-profile':
        return <ProfileSettingsPage onNavigatePath={navigateToPath} />;
      case 'settings-account':
        return <AccountSettingsPage onNavigatePath={navigateToPath} />;
      case 'auth-callback':
        return <AuthCallbackPage onNavigatePath={navigateToPath} />;
      case 'admin-dashboard':
        return <AdminDashboardPage admin={adminUseCases} onNavigatePath={navigateToPath} />;
      case 'admin-users':
        return <AdminUsersPage admin={adminUseCases} onNavigatePath={navigateToPath} />;
      case 'admin-reports':
        return <AdminReportsPage admin={adminUseCases} onNavigatePath={navigateToPath} />;
      case 'admin-content':
        return <AdminContentPage admin={adminUseCases} onNavigatePath={navigateToPath} />;
      case 'admin-audit':
        return <AdminAuditPage admin={adminUseCases} onNavigatePath={navigateToPath} />;
    }
  };

  const renderPage = (routeId: RouteId) => {
    switch (routeId) {
      case 'home':
        return (
          <HomeFeedPage
            onNavigate={navigate}
            onNavigatePath={navigateToPath}
            autoOpenComposerKey={composerSignal}
          />
        );
      case 'discussions':
        return <DiscussionsPage onNavigate={navigate} onNavigatePath={navigateToPath} />;
      case 'qa':
        return <QuestionsPage onNavigate={navigate} onNavigatePath={navigateToPath} />;
      case 'projects':
        return <ProjectsPage onNavigate={navigate} />;
      case 'tools':
        return <ToolsPage onNavigate={navigate} />;
      case 'lab':
        return <DevLabPage />;
      case 'ai-updates':
        return <AiUpdatesPage />;
      case 'ai-mentor':
        return <AiMentorPage />;
      case 'groups':
        return <GroupsPage />;
      case 'learning':
        return <LearningPage />;
      case 'stacks':
        return <WorkspaceStacksPage onNavigate={navigate} />;
      case 'members':
        return <MembersPage onNavigate={navigate} />;
      case 'profile':
        return <ProfilePage onNavigate={navigate} onNavigatePath={navigateToPath} />;
    }
  };

  const isAdminStandalone = Boolean(effectiveStandaloneRoute?.id.startsWith('admin-'));
  const routeKey = effectiveStandaloneRoute?.path ?? currentRoute.id;

  return (
    <>
      <LaunchScreen open={launchOpen} isRtl={isRtl} onFinish={handleFinishLaunch} />
      {isAdminStandalone && effectiveStandaloneRoute ? (
        <RouteErrorBoundary
          isRtl={isRtl}
          resetKey={routeKey}
          onGoHome={() => navigateToPath('/')}
        >
          <Suspense
            fallback={
              <div className="min-h-screen bg-[var(--ydc-bg)] p-6 flex items-center justify-center">
                <div className="w-full max-w-xl">
                  <SkeletonBlock lines={5} />
                </div>
              </div>
            }
          >
            {renderStandalone(effectiveStandaloneRoute)}
          </Suspense>
        </RouteErrorBoundary>
      ) : (
        <AppShell
          currentRoute={currentRoute}
          standaloneLabel={effectiveStandaloneRoute}
          onNavigate={navigate}
          onNavigatePath={navigateToPath}
          onCreateNew={handleCreateNew}
        >
          <RouteErrorBoundary
            isRtl={isRtl}
            resetKey={routeKey}
            onGoHome={() => navigate('home')}
          >
            <Suspense fallback={<SkeletonBlock lines={5} />}>
              {effectiveStandaloneRoute
                ? renderStandalone(effectiveStandaloneRoute)
                : renderPage(currentRoute.id)}
            </Suspense>
          </RouteErrorBoundary>
        </AppShell>
      )}
    </>
  );
};

const AuthAwareCommunityBridge: React.FC<{
  readonly useCases: ReturnType<typeof createPhaseOneUseCases>;
  readonly stacksUseCases: ReturnType<typeof createStacksUseCases>;
  readonly forumUseCases: ReturnType<typeof createForumUseCases>;
  readonly profileUseCases: ReturnType<typeof createProfileUseCases>;
  readonly children: React.ReactNode;
}> = ({ useCases, stacksUseCases, forumUseCases, profileUseCases, children }) => {
  const { session } = useAuth();
  return (
    <CommunityProvider
      useCases={useCases}
      stacksUseCases={stacksUseCases}
      forumUseCases={forumUseCases}
      profileUseCases={profileUseCases}
      isAuthenticated={session.isAuthenticated}
    >
      {children}
    </CommunityProvider>
  );
};

export default function App() {
  const useCases = useMemo(() => createPhaseOneUseCases(), []);
  const stacksUseCases = useMemo(() => createStacksUseCases(), []);
  const forumUseCases = useMemo(() => createForumUseCases(), []);
  const authUseCases = useMemo(() => createAuthUseCases(), []);
  const profileUseCases = useMemo(() => createProfileUseCases(), []);
  const notificationUseCases = useMemo(() => createNotificationUseCases(), []);
  const adminUseCases = useMemo(() => createAdminUseCases(), []);
  const isDemoMode = getAppMode() === 'demo';

  return (
    <AuthProvider authUseCases={authUseCases} profileUseCases={profileUseCases}>
      <NotificationProvider
        notificationUseCases={notificationUseCases}
        isDemoMode={isDemoMode}
      >
        <AuthAwareCommunityBridge
          useCases={useCases}
          stacksUseCases={stacksUseCases}
          forumUseCases={forumUseCases}
          profileUseCases={profileUseCases}
        >
          <AppContent adminUseCases={adminUseCases} />
        </AuthAwareCommunityBridge>
      </NotificationProvider>
    </AuthProvider>
  );
}
