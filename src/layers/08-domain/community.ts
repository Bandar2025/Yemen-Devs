import type { DataOrigin } from './navigation';

export type PostKind = 'feed' | 'discussion' | 'question';
export type FeedSortTab = 'all' | 'latest' | 'following' | 'active' | 'questions' | 'projects';
export type QuestionStatus = 'open' | 'solved' | 'needs-info';
export type ProjectMaturity = 'open-source' | 'prototype' | 'active-dev';
export type ToolLicense = 'open-source' | 'free-tier' | 'cloud';
export type AiUpdateImpact = 'models' | 'dev-tools' | 'infrastructure' | 'research';
export type GroupScope = 'regional' | 'specialty';
export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';
export type MemberAvailability = 'available' | 'mentoring' | 'focused';

export interface MemberProfile {
  readonly id: string;
  readonly handle: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly avatarUrl?: string | null;
  readonly roleTitleAr: string;
  readonly roleTitleEn: string;
  readonly cityAr: string;
  readonly cityEn: string;
  readonly bioAr: string;
  readonly bioEn: string;
  readonly skills: readonly string[];
  readonly availability: MemberAvailability;
  readonly projectsCount: number;
  readonly answersCount: number;
  readonly joinedYear: number;
  readonly isFollowedByPreview: boolean;
  readonly origin: DataOrigin;
}

export interface CommentItem {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly authorRole: string;
  readonly body: string;
  readonly createdAtLabel: string;
  readonly isAcceptedAnswer?: boolean;
  readonly origin: DataOrigin;
}

export interface CommunityPost {
  readonly id: string;
  readonly kind: PostKind;
  readonly authorId: string;
  readonly title: string;
  readonly excerpt: string;
  readonly body: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly tags: readonly string[];
  readonly createdAtIso: string;
  readonly createdAtLabelAr: string;
  readonly createdAtLabelEn: string;
  readonly readMinutes: number;
  readonly likesCount: number;
  readonly commentsCount: number;
  readonly discussionStanceAr?: string;
  readonly questionStatus?: QuestionStatus;
  readonly environmentStack?: string;
  readonly origin: DataOrigin;
}

export interface DeveloperProject {
  readonly id: string;
  readonly ownerId: string;
  readonly name: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly stack: readonly string[];
  readonly maturity: ProjectMaturity;
  readonly contributorsNeeded: readonly string[];
  readonly starsCount: number;
  readonly repoUrl: string;
  readonly origin: DataOrigin;
}

export interface TechTool {
  readonly id: string;
  readonly name: string;
  readonly categoryAr: string;
  readonly categoryEn: string;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly license: ToolLicense;
  readonly bestForAr: string;
  readonly bestForEn: string;
  readonly url: string;
  readonly savesCount: number;
  readonly origin: DataOrigin;
}

export interface AiUpdate {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly sourceName: string;
  readonly publishedLabelAr: string;
  readonly publishedLabelEn: string;
  readonly impact: AiUpdateImpact;
  readonly takeawayAr: string;
  readonly takeawayEn: string;
  readonly tags: readonly string[];
  readonly origin: DataOrigin;
}

export interface TechGroup {
  readonly id: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly scope: GroupScope;
  readonly focusAr: string;
  readonly focusEn: string;
  readonly regionOrTrackAr: string;
  readonly regionOrTrackEn: string;
  readonly cadenceAr: string;
  readonly cadenceEn: string;
  readonly membersCount: number;
  readonly origin: DataOrigin;
}

export interface LearningResource {
  readonly id: string;
  readonly titleAr: string;
  readonly titleEn: string;
  readonly trackAr: string;
  readonly trackEn: string;
  readonly level: LearningLevel;
  readonly language: 'ar' | 'en';
  readonly estimatedHours: number;
  readonly modulesCount: number;
  readonly summaryAr: string;
  readonly summaryEn: string;
  readonly origin: DataOrigin;
}

export interface CommunitySnapshot {
  readonly sourceMode: 'phase-1-demo-seed';
  readonly previewProfileId: string;
  readonly members: readonly MemberProfile[];
  readonly posts: readonly CommunityPost[];
  readonly comments: readonly CommentItem[];
  readonly projects: readonly DeveloperProject[];
  readonly tools: readonly TechTool[];
  readonly aiUpdates: readonly AiUpdate[];
  readonly groups: readonly TechGroup[];
  readonly learningResources: readonly LearningResource[];
}
