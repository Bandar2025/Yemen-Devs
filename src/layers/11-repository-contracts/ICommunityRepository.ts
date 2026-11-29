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

export interface ICommunityRepository {
  getSnapshot(): CommunitySnapshot;
  getMembers(): readonly MemberProfile[];
  getPosts(): readonly CommunityPost[];
  getCommentsForPost(postId: string): readonly CommentItem[];
  getProjects(): readonly DeveloperProject[];
  getTools(): readonly TechTool[];
  getAiUpdates(): readonly AiUpdate[];
  getGroups(): readonly TechGroup[];
  getLearningResources(): readonly LearningResource[];
}
