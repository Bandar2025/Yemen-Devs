// ==============================================================================
// Yemen Developers Community — Domain Types & Pure Helpers: Notifications & Global Search
// Pure TypeScript only — no React or browser globals.
// ==============================================================================

import type { CommunityPost, DeveloperProject, MemberProfile } from './community';
import type { DataOrigin } from './navigation';
import type { Post } from './post';
import type { UserProfile } from './user';

export type NotificationType =
  | 'comment'
  | 'like'
  | 'mention'
  | 'reply'
  | 'project_star'
  | 'system';
export type NotificationTargetType = 'post' | 'discussion' | 'question' | 'project' | 'profile';
export type NotificationFilter = 'all' | 'mentions' | 'comments' | 'unread';
export type NotificationOrigin = DataOrigin | 'supabase';

export interface NotificationItem {
  readonly id: string;
  readonly recipientId: string;
  readonly actorId: string | null;
  readonly actorName: string;
  readonly actorUsername?: string | null;
  readonly type: NotificationType;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly bodyAr: string;
  readonly bodyEn: string;
  readonly targetType: NotificationTargetType;
  readonly targetId: string;
  readonly referenceId?: string;
  readonly isRead?: boolean;
  readonly readAt: string | null;
  readonly createdAt: string;
  readonly origin: NotificationOrigin;
}

export interface CreateNotificationInput {
  readonly recipientId?: string;
  readonly recipientUsername?: string;
  readonly type: NotificationType;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly bodyAr: string;
  readonly bodyEn: string;
  readonly targetType: NotificationTargetType;
  readonly targetId: string;
}

export type GlobalSearchScope = 'all' | 'discussions' | 'members' | 'projects';

export interface GlobalSearchResults {
  readonly query: string;
  readonly discussions: readonly CommunityPost[];
  readonly members: readonly MemberProfile[];
  readonly projects: readonly DeveloperProject[];
  readonly totalCount: number;
}

export interface ServerSearchResults {
  readonly query: string;
  readonly posts: readonly Post[];
  readonly profiles: readonly UserProfile[];
}

/**
 * Extracts unique lowercase @username handles referenced in comment or post text.
 */
export function extractMentionHandles(text: string): readonly string[] {
  const matches = text.matchAll(/(?:^|\s)@([a-zA-Z0-9_]{3,30})\b/g);
  const unique = new Set<string>();
  for (const match of matches) {
    if (match[1]) {
      unique.add(match[1].toLowerCase());
    }
  }
  return Array.from(unique);
}
