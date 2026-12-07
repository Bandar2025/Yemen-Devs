import React from 'react';
import {
  BookOpen,
  Box,
  Cpu,
  FlaskConical,
  FolderGit2,
  HelpCircle,
  Home,
  Layers,
  MessageSquare,
  Sparkles,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import type { RouteId } from '../../08-domain';

export function renderRouteIcon(id: RouteId, className = 'w-4 h-4 shrink-0'): React.ReactNode {
  switch (id) {
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'discussions':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'qa':
      return <HelpCircle className={className} aria-hidden="true" />;
    case 'projects':
      return <FolderGit2 className={className} aria-hidden="true" />;
    case 'tools':
      return <Wrench className={className} aria-hidden="true" />;
    case 'lab':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'ai-updates':
      return <Cpu className={className} aria-hidden="true" />;
    case 'ai-mentor':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'groups':
      return <Layers className={className} aria-hidden="true" />;
    case 'learning':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'stacks':
      return <Box className={className} aria-hidden="true" />;
    case 'members':
      return <Users className={className} aria-hidden="true" />;
    case 'profile':
      return <User className={className} aria-hidden="true" />;
  }
}
