import type {
  CommunityPost,
  DeveloperProject,
  GlobalSearchResults,
  MemberProfile,
  NotificationFilter,
  NotificationItem,
} from '../08-domain';

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

function scoreMatch(q: string, primary: string, secondary: readonly (string | undefined)[]): number {
  const p = primary.toLowerCase();
  if (p === q) return 100;
  if (p.startsWith(q)) return 80;
  if (p.includes(q)) return 60;
  for (const field of secondary) {
    if ((field ?? '').toLowerCase().includes(q)) {
      return 30;
    }
  }
  return 0;
}

export function searchCommunityEntities(params: {
  readonly query: string;
  readonly posts: readonly CommunityPost[];
  readonly members: readonly MemberProfile[];
  readonly membersById: ReadonlyMap<string, MemberProfile>;
  readonly projects: readonly DeveloperProject[];
  readonly limitPerGroup?: number;
}): GlobalSearchResults {
  const q = normalizeQuery(params.query);
  const limit = params.limitPerGroup ?? 5;

  if (!q) {
    return {
      query: '',
      discussions: [],
      members: [],
      projects: [],
      totalCount: 0,
    };
  }

  const discussions = params.posts
    .map((post) => {
      const author = params.membersById.get(post.authorId);
      const score = scoreMatch(q, post.title, [
        post.excerpt,
        post.body,
        post.categoryAr,
        post.categoryEn,
        post.discussionStanceAr,
        post.environmentStack,
        author?.nameAr,
        author?.nameEn,
        author?.handle,
        ...post.tags,
      ]);
      return { post, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aDisc = a.post.kind === 'discussion' ? 1 : 0;
      const bDisc = b.post.kind === 'discussion' ? 1 : 0;
      if (bDisc !== aDisc) return bDisc - aDisc;
      return b.post.commentsCount - a.post.commentsCount;
    })
    .slice(0, limit)
    .map((entry) => entry.post);

  const members = params.members
    .map((member) => {
      const score = Math.max(
        scoreMatch(q, member.nameAr, [
          member.nameEn,
          member.handle,
          `@${member.handle}`,
          member.roleTitleAr,
          member.roleTitleEn,
          member.cityAr,
          member.cityEn,
          ...member.skills,
        ]),
        scoreMatch(q, member.handle, [member.nameEn]),
      );
      return { member, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.member.answersCount - a.member.answersCount)
    .slice(0, limit)
    .map((entry) => entry.member);

  const projects = params.projects
    .map((project) => {
      const owner = params.membersById.get(project.ownerId);
      const score = scoreMatch(q, project.name, [
        project.summaryAr,
        project.summaryEn,
        owner?.nameAr,
        owner?.nameEn,
        ...project.stack,
        ...project.contributorsNeeded,
      ]);
      return { project, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.project.starsCount - a.project.starsCount)
    .slice(0, limit)
    .map((entry) => entry.project);

  return {
    query: params.query.trim(),
    discussions,
    members,
    projects,
    totalCount: discussions.length + members.length + projects.length,
  };
}

export function countUnreadNotifications(items: readonly NotificationItem[]): number {
  let count = 0;
  for (const item of items) {
    if (!item.readAt && item.isRead !== true) count += 1;
  }
  return count;
}

export function filterNotifications(
  items: readonly NotificationItem[],
  filter: NotificationFilter,
): readonly NotificationItem[] {
  if (filter === 'unread') {
    return items.filter((item) => item.readAt === null && item.isRead !== true);
  }
  if (filter === 'mentions') {
    return items.filter((item) => item.type === 'mention');
  }
  if (filter === 'comments') {
    return items.filter((item) => item.type === 'comment' || item.type === 'reply');
  }
  return items;
}
