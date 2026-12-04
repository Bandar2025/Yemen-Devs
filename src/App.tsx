import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  createAuthUseCases,
  createNotificationUseCases,
  createPhaseOneUseCases,
  createProfileUseCases,
  getAppMode,
} from './compositionRoot';
import { AppShell, HomeFeedPage, LaunchScreen } from './layers/02-presentation';
import { SkeletonBlock } from './layers/03-design-system';
import {
  AuthProvider,
  CommunityProvider,
  NotificationProvider,
  useAuth,
  useCommunityState,
} from './layers/04-ui-state';
import { useAppRouter, type StandaloneRouteMatch } from './layers/05-routing';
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

const AuthCallbackPage: React.FC<{ readonly onNavigatePath: (path: string) => void }> = ({
  onNavigatePath,
}) => {
  const { refreshUser } = useAuth();
  useEffect(() => {
    refreshUser().then(() => onNavigatePath('/settings/profile'));
  }, [refreshUser, onNavigatePath]);
  return <SkeletonBlock lines={4} />;
};

const AppContent: React.FC = () => {
  const { currentRoute, standaloneRoute, navigate, navigateToPath } = useAppRouter();
  const { isRtl } = useCommunityState();
  const [composerSignal, setComposerSignal] = useState(0);
  const [launchOpen, setLaunchOpen] = useState(true);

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
      case 'settings-profile':
        return <ProfileSettingsPage onNavigatePath={navigateToPath} />;
      case 'settings-account':
        return <AccountSettingsPage onNavigatePath={navigateToPath} />;
      case 'auth-callback':
        return <AuthCallbackPage onNavigatePath={navigateToPath} />;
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
        return <DiscussionsPage onNavigate={navigate} />;
      case 'qa':
        return <QuestionsPage onNavigate={navigate} />;
      case 'projects':
        return <ProjectsPage onNavigate={navigate} />;
      case 'tools':
        return <ToolsPage onNavigate={navigate} />;
      case 'lab':
        return <DevLabPage />;
      case 'ai-updates':
        return <AiUpdatesPage />;
      case 'groups':
        return <GroupsPage />;
      case 'learning':
        return <LearningPage />;
      case 'members':
        return <MembersPage onNavigate={navigate} />;
      case 'profile':
        return <ProfilePage onNavigate={navigate} />;
    }
  };

  return (
    <>
      <LaunchScreen open={launchOpen} isRtl={isRtl} onFinish={handleFinishLaunch} />
      <AppShell
        currentRoute={currentRoute}
        standaloneLabel={standaloneRoute}
        onNavigate={navigate}
        onNavigatePath={navigateToPath}
        onCreateNew={handleCreateNew}
      >
        <Suspense fallback={<SkeletonBlock lines={5} />}>
          {standaloneRoute ? renderStandalone(standaloneRoute) : renderPage(currentRoute.id)}
        </Suspense>
      </AppShell>
    </>
  );
};

export default function App() {
  const useCases = useMemo(() => createPhaseOneUseCases(), []);
  const authUseCases = useMemo(() => createAuthUseCases(), []);
  const profileUseCases = useMemo(() => createProfileUseCases(), []);
  const notificationUseCases = useMemo(() => createNotificationUseCases(), []);
  const isDemoMode = getAppMode() === 'demo';

  return (
    <AuthProvider authUseCases={authUseCases} profileUseCases={profileUseCases}>
      <NotificationProvider
        notificationUseCases={notificationUseCases}
        isDemoMode={isDemoMode}
      >
        <CommunityProvider useCases={useCases}>
          <AppContent />
        </CommunityProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
