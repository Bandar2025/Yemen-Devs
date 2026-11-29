import type {
  AiUpdate,
  CommentItem,
  CommunityPost,
  CommunitySnapshot,
  DeveloperProject,
  LearningResource,
  MemberProfile,
  TechGroup,
  TechTool,
} from '../08-domain';
import type { ICommunityRepository } from '../11-repository-contracts';
import { DEMO_COMMUNITY_SNAPSHOT } from './demoSeedData';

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
}
