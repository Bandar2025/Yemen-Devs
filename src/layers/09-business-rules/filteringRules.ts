import type {
  AiUpdate,
  AiUpdateImpact,
  DeveloperProject,
  GroupScope,
  IdeaDifficulty,
  IdeaDomain,
  InteractiveToolMeta,
  LabToolCategory,
  LabToolDefinition,
  LearningLevel,
  LearningResource,
  MemberAvailability,
  MemberProfile,
  ProjectIdea,
  ProjectMaturity,
  QuestionStatus,
  TechGroup,
  TechTool,
  ToolCategory,
  ToolLicense,
  CommunityPost,
} from '../08-domain';

export function matchesSearch(query: string, fields: readonly (string | undefined)[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((field) => (field ?? '').toLowerCase().includes(q));
}

export function filterQuestions(
  posts: readonly CommunityPost[],
  status: QuestionStatus | 'all',
  query: string,
): readonly CommunityPost[] {
  return posts.filter((post) => {
    if (post.kind !== 'question') return false;
    if (status !== 'all' && post.questionStatus !== status) return false;
    return matchesSearch(query, [
      post.title,
      post.excerpt,
      post.environmentStack,
      ...post.tags,
    ]);
  });
}

export function filterProjectIdeas(
  ideas: readonly ProjectIdea[],
  domain: IdeaDomain | 'all',
  difficulty: IdeaDifficulty | 'all',
  query: string,
): readonly ProjectIdea[] {
  return ideas.filter((idea) => {
    if (domain !== 'all' && idea.domain !== domain) return false;
    if (difficulty !== 'all' && idea.difficulty !== difficulty) return false;
    return matchesSearch(query, [
      idea.titleAr,
      idea.titleEn,
      idea.summaryAr,
      idea.summaryEn,
      ...idea.suggestedStack,
      idea.targetAudienceAr,
    ]);
  });
}

export function filterInteractiveTools(
  tools: readonly InteractiveToolMeta[],
  category: ToolCategory | 'all',
  query: string,
): readonly InteractiveToolMeta[] {
  return tools.filter((tool) => {
    if (category !== 'all' && tool.category !== category) return false;
    return matchesSearch(query, [
      tool.nameAr,
      tool.nameEn,
      tool.summaryAr,
      tool.summaryEn,
      tool.categoryAr,
      tool.categoryEn,
    ]);
  });
}

export function filterLabTools(
  tools: readonly LabToolDefinition[],
  category: LabToolCategory | 'all' | 'favorites',
  query: string,
  favoriteIds?: ReadonlySet<string>,
): readonly LabToolDefinition[] {
  return tools.filter((tool) => {
    if (category === 'favorites') {
      if (!favoriteIds || !favoriteIds.has(tool.id)) return false;
    } else if (category !== 'all' && tool.category !== category) {
      return false;
    }
    return matchesSearch(query, [
      tool.nameAr,
      tool.nameEn,
      tool.descriptionAr,
      tool.descriptionEn,
      tool.categoryAr,
      tool.categoryEn,
    ]);
  });
}

export function filterDiscussions(
  posts: readonly CommunityPost[],
  category: string,
  query: string,
): readonly CommunityPost[] {
  return posts.filter((post) => {
    if (post.kind !== 'discussion') return false;
    if (category !== 'all' && post.categoryEn !== category && post.categoryAr !== category) {
      return false;
    }
    return matchesSearch(query, [
      post.title,
      post.excerpt,
      post.discussionStanceAr,
      ...post.tags,
    ]);
  });
}

export function filterProjects(
  projects: readonly DeveloperProject[],
  maturity: ProjectMaturity | 'all',
  stackFilter: string,
  query: string,
): readonly DeveloperProject[] {
  return projects.filter((project) => {
    if (maturity !== 'all' && project.maturity !== maturity) return false;
    if (
      stackFilter !== 'all' &&
      !project.stack.some((item) => item.toLowerCase() === stackFilter.toLowerCase())
    ) {
      return false;
    }
    return matchesSearch(query, [
      project.name,
      project.summaryAr,
      project.summaryEn,
      ...project.stack,
    ]);
  });
}

export function filterTools(
  tools: readonly TechTool[],
  license: ToolLicense | 'all',
  query: string,
): readonly TechTool[] {
  return tools.filter((tool) => {
    if (license !== 'all' && tool.license !== license) return false;
    return matchesSearch(query, [
      tool.name,
      tool.categoryAr,
      tool.categoryEn,
      tool.summaryAr,
      tool.summaryEn,
    ]);
  });
}

export function filterAiUpdates(
  updates: readonly AiUpdate[],
  impact: AiUpdateImpact | 'all',
  query: string,
): readonly AiUpdate[] {
  return updates.filter((item) => {
    if (impact !== 'all' && item.impact !== impact) return false;
    return matchesSearch(query, [
      item.titleAr,
      item.titleEn,
      item.sourceName,
      item.takeawayAr,
      ...item.tags,
    ]);
  });
}

export function filterGroups(
  groups: readonly TechGroup[],
  scope: GroupScope | 'all',
  query: string,
): readonly TechGroup[] {
  return groups.filter((group) => {
    if (scope !== 'all' && group.scope !== scope) return false;
    return matchesSearch(query, [
      group.nameAr,
      group.nameEn,
      group.focusAr,
      group.regionOrTrackAr,
    ]);
  });
}

export function filterLearningResources(
  resources: readonly LearningResource[],
  level: LearningLevel | 'all',
  language: 'all' | 'ar' | 'en',
  query: string,
): readonly LearningResource[] {
  return resources.filter((resource) => {
    if (level !== 'all' && resource.level !== level) return false;
    if (language !== 'all' && resource.language !== language) return false;
    return matchesSearch(query, [
      resource.titleAr,
      resource.titleEn,
      resource.trackAr,
      resource.summaryAr,
    ]);
  });
}

export function filterMembers(
  members: readonly MemberProfile[],
  cityFilter: string,
  availability: MemberAvailability | 'all',
  query: string,
): readonly MemberProfile[] {
  return members.filter((member) => {
    if (cityFilter !== 'all' && member.cityEn !== cityFilter && member.cityAr !== cityFilter) {
      return false;
    }
    if (availability !== 'all' && member.availability !== availability) return false;
    return matchesSearch(query, [
      member.nameAr,
      member.nameEn,
      member.roleTitleAr,
      member.cityAr,
      ...member.skills,
    ]);
  });
}
