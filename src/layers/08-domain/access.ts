import type { PostKind } from './community';

export interface AccessBoundaryState {
  readonly mode: 'phase-1-demo-preview' | 'phase-2-supabase-auth';
  readonly isAuthenticated: boolean;
  readonly canPersistToServer: boolean;
  readonly previewProfileId: string;
  readonly noticeAr: string;
  readonly noticeEn: string;
}

export interface StoredComposerDraft {
  readonly kind: PostKind;
  readonly title: string;
  readonly body: string;
  readonly tagsRaw: string;
  readonly environmentStack?: string;
  readonly updatedAt: string;
}
