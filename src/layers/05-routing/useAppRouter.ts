import { useCallback, useEffect, useState } from 'react';
import type { RouteId, RouteMeta } from '../08-domain';
import {
  getRouteById,
  matchRouteByPath,
  matchStandalonePath,
  type StandaloneRouteMatch,
} from './routes';

export interface AppRouterState {
  readonly currentRoute: RouteMeta;
  readonly standaloneRoute: StandaloneRouteMatch | null;
  readonly navigate: (routeId: RouteId) => void;
  readonly navigateToPath: (path: string) => void;
}

export function useAppRouter(): AppRouterState {
  const [currentRoute, setCurrentRoute] = useState<RouteMeta>(() => {
    if (typeof window === 'undefined') {
      return getRouteById('home');
    }
    return matchRouteByPath(window.location.pathname);
  });

  const [standaloneRoute, setStandaloneRoute] = useState<StandaloneRouteMatch | null>(() => {
    if (typeof window === 'undefined') return null;
    return matchStandalonePath(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      setStandaloneRoute(matchStandalonePath(window.location.pathname));
      setCurrentRoute(matchRouteByPath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigate = useCallback((routeId: RouteId) => {
    const target = getRouteById(routeId);
    if (typeof window !== 'undefined' && window.location.pathname !== target.path) {
      window.history.pushState({ routeId }, '', target.path);
    }
    setStandaloneRoute(null);
    setCurrentRoute(target);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const navigateToPath = useCallback((rawPath: string) => {
    const normalizedInput = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const cleanPath = normalizedInput.split('?')[0].split('#')[0] || '/';
    if (
      typeof window !== 'undefined' &&
      `${window.location.pathname}${window.location.search}${window.location.hash}` !==
        normalizedInput
    ) {
      window.history.pushState({ path: normalizedInput }, '', normalizedInput);
    }
    const standalone = matchStandalonePath(cleanPath);
    setStandaloneRoute(standalone);
    setCurrentRoute(matchRouteByPath(cleanPath));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return {
    currentRoute,
    standaloneRoute,
    navigate,
    navigateToPath,
  };
}
