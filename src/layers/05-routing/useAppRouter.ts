import { useCallback, useEffect, useState } from 'react';
import type { RouteId, RouteMeta } from '../08-domain';
import { getRouteById, matchRouteByPath } from './routes';

export interface AppRouterState {
  readonly currentRoute: RouteMeta;
  readonly navigate: (routeId: RouteId) => void;
}

export function useAppRouter(): AppRouterState {
  const [currentRoute, setCurrentRoute] = useState<RouteMeta>(() => {
    if (typeof window === 'undefined') {
      return getRouteById('home');
    }
    return matchRouteByPath(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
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
    setCurrentRoute(target);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return {
    currentRoute,
    navigate,
  };
}
