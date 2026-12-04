import type {
  AiUpdate,
  CommentItem,
  CommunityPost,
  CommunitySnapshot,
  CuratedSite,
  DailyChallenge,
  DeveloperProject,
  InteractiveToolMeta,
  LabToolDefinition,
  LanguageGuide,
  LearningResource,
  MemberProfile,
  ProjectIdea,
  RoadmapTrack,
  TechGroup,
  TechTool,
} from '../08-domain';
import type { ICommunityRepository } from '../11-repository-contracts';
import { DEMO_COMMUNITY_SNAPSHOT } from './demoSeedData';
import {
  DEMO_CURATED_SITES,
  DEMO_DAILY_CHALLENGES,
  DEMO_INTERACTIVE_TOOLS,
  DEMO_LANGUAGE_GUIDES,
  DEMO_PROJECT_IDEAS,
  DEMO_ROADMAP_TRACKS,
} from './labSeedData';
import { LAB_TOOL_REGISTRY } from './toolRegistry';

export class DemoCommunityAdapter implements ICommunityRepository {
  private readonly snapshot: CommunitySnapshot;

  constructor(snapshot: CommunitySnapshot = DEMO_COMMUNITY_SNAPSHOT) {
    this.snapshot = snapshot;
  }

  getSnapshot(): CommunitySnapshot {
    return this.snapshot;
  }

  getMembers(): readonly MemberProfile[] {
    return this.snapshot.members;
  }

  getPosts(): readonly CommunityPost[] {
    return this.snapshot.posts;
  }

  getCommentsForPost(postId: string): readonly CommentItem[] {
    return this.snapshot.comments.filter((comment) => comment.postId === postId);
  }

  getProjects(): readonly DeveloperProject[] {
    return this.snapshot.projects;
  }

  getTools(): readonly TechTool[] {
    return this.snapshot.tools;
  }

  getAiUpdates(): readonly AiUpdate[] {
    return this.snapshot.aiUpdates;
  }

  getGroups(): readonly TechGroup[] {
    return this.snapshot.groups;
  }

  getLearningResources(): readonly LearningResource[] {
    return this.snapshot.learningResources;
  }

  getProjectIdeas(): readonly ProjectIdea[] {
    return DEMO_PROJECT_IDEAS;
  }

  getInteractiveTools(): readonly InteractiveToolMeta[] {
    return DEMO_INTERACTIVE_TOOLS;
  }

  getLabTools(): readonly LabToolDefinition[] {
    return LAB_TOOL_REGISTRY;
  }

  getLanguageGuides(): readonly LanguageGuide[] {
    return DEMO_LANGUAGE_GUIDES;
  }

  getRoadmapTracks(): readonly RoadmapTrack[] {
    return DEMO_ROADMAP_TRACKS;
  }

  getDailyChallenges(): readonly DailyChallenge[] {
    return DEMO_DAILY_CHALLENGES;
  }

  getCuratedSites(): readonly CuratedSite[] {
    return DEMO_CURATED_SITES;
  }
}

