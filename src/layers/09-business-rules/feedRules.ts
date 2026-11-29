import type {
  CommunityPost,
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
}): readonly CommunityPost[] {
  const normalizedQuery = params.query.trim().toLowerCase();

  let filtered = params.posts.filter((post) => {
    if (params.tab === 'following') {
      const author = params.membersById.get(post.authorId);
      if (!author?.isFollowedByPreview && post.origin !== 'local-session') {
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
