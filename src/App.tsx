import React, { Suspense, lazy, useMemo } from 'react';
import { createPhaseOneUseCases } from './compositionRoot';
import { AppShell, HomeFeedPage } from './layers/02-presentation';
import { SkeletonBlock } from './layers/03-design-system';
import { CommunityProvider } from './layers/04-ui-state';
import { useAppRouter } from './layers/05-routing';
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

const AppContent: React.FC = () => {
  const { currentRoute, navigate } = useAppRouter();

  const renderPage = (routeId: RouteId) => {
    switch (routeId) {
      case 'home':
        return <HomeFeedPage onNavigate={navigate} />;
      case 'discussions':
        return <DiscussionsPage onNavigate={navigate} />;
      case 'qa':
        return <QuestionsPage onNavigate={navigate} />;
      case 'projects':
        return <ProjectsPage onNavigate={navigate} />;
      case 'tools':
        return <ToolsPage />;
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
    <AppShell currentRoute={currentRoute} onNavigate={navigate}>
      <Suspense fallback={<SkeletonBlock lines={5} />}>
        {renderPage(currentRoute.id)}
      </Suspense>
    </AppShell>
  );
};

export default function App() {
  const useCases = useMemo(() => createPhaseOneUseCases(), []);

  return (
    <CommunityProvider useCases={useCases}>
      <AppContent />
    </CommunityProvider>
  );
}
