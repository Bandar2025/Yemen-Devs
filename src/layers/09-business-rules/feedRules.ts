import type {
  CommunityPost,
  DeveloperProject,
  FeedSortTab,
  MemberProfile,
} from '../08-domain';

export function buildMemberLookup(
  members: readonly MemberProfile[],
): ReadonlyMap<string, MemberProfile> {
  const map = new Map<string, MemberProfile>();
  for (const member of members) {
    map.set(member.id, member);
  }
  return map;
}

export function sortAndFilterFeedPosts(params: {
  posts: readonly CommunityPost[];
  membersById: ReadonlyMap<string, MemberProfile>;
  tab: FeedSortTab;
  query: string;
  likedPostIds: ReadonlySet<string>;
  extraCommentsByPost: ReadonlyMap<string, number>;
  bookmarkedIds?: ReadonlySet<string>;
  bookmarkedOnly?: boolean;
  tag?: string;
}): readonly CommunityPost[] {
  const normalizedQuery = params.query.trim().toLowerCase();
  const normalizedTag = params.tag?.trim().replace(/^#/, '').toLowerCase() ?? '';

  let filtered = params.posts.filter((post) => {
    if (params.bookmarkedOnly) {
      if (!params.bookmarkedIds || !params.bookmarkedIds.has(post.id)) {
        return false;
      }
    }

    if (normalizedTag && normalizedTag !== 'all') {
      const hasTag = post.tags.some(
        (t) => t.trim().replace(/^#/, '').toLowerCase() === normalizedTag,
      );
      if (!hasTag) {
        return false;
      }
    }

    if (params.tab === 'following') {
      const author = params.membersById.get(post.authorId);
      if (!author?.isFollowedByPreview && post.origin !== 'local-session') {
        return false;
      }
    } else if (params.tab === 'questions') {
      if (post.kind !== 'question') {
        return false;
      }
    } else if (params.tab === 'projects') {
      const isProjectPost =
        post.tags.some((t) => /^(project|projects|open-source|github|مشاريع|مشروع)$/i.test(t.trim())) ||
        /مشروع|مشاريع|project|open\s?source|github/i.test(
          `${post.title} ${post.categoryAr} ${post.categoryEn}`,
        );
      if (!isProjectPost) {
        return false;
      }
    }

    if (!normalizedQuery) {
      return true;
    }

    const author = params.membersById.get(post.authorId);
    const searchableText = [
      post.title,
      post.excerpt,
      post.categoryAr,
      post.categoryEn,
      author?.nameAr ?? '',
      author?.nameEn ?? '',
      ...post.tags,
    ]
      .join(' ')
      .toLowerCase();

    return searchableText.includes(normalizedQuery);
  });

  if (params.tab === 'active') {
    filtered = [...filtered].sort((a, b) => {
      const aScore =
        a.likesCount +
        (params.likedPostIds.has(a.id) ? 1 : 0) +
        (a.commentsCount + (params.extraCommentsByPost.get(a.id) ?? 0)) * 2;
      const bScore =
        b.likesCount +
        (params.likedPostIds.has(b.id) ? 1 : 0) +
        (b.commentsCount + (params.extraCommentsByPost.get(b.id) ?? 0)) * 2;
      return bScore - aScore;
    });
  } else {
    filtered = [...filtered].sort(
      (a, b) => Date.parse(b.createdAtIso) - Date.parse(a.createdAtIso),
    );
  }

  return filtered;
}

export function filterSavedProjects(params: {
  projects: readonly DeveloperProject[];
  bookmarkedIds: ReadonlySet<string>;
  query: string;
}): readonly DeveloperProject[] {
  const normalizedQuery = params.query.trim().toLowerCase();

  return params.projects.filter((project) => {
    if (!params.bookmarkedIds.has(project.id)) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchableText = [
      project.name,
      project.summaryAr,
      project.summaryEn,
      ...project.stack,
    ]
      .join(' ')
      .toLowerCase();
    return searchableText.includes(normalizedQuery);
  });
}

export interface FeedTagCount {
  readonly tag: string;
  readonly count: number;
}

export function extractPopularFeedTags(
  posts: readonly CommunityPost[],
  maxTags = 12,
): readonly FeedTagCount[] {
  const counts = new Map<string, { display: string; count: number }>();

  for (const post of posts) {
    const seenInPost = new Set<string>();
    for (const rawTag of post.tags) {
      const clean = rawTag.trim().replace(/^#/, '');
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seenInPost.has(key)) continue;
      seenInPost.add(key);

      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { display: clean, count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, maxTags)
    .map((entry) => ({ tag: entry.display, count: entry.count }));
}
