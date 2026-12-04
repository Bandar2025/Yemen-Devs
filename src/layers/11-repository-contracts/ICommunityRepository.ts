import type {
  AiUpdate,
  CommentItem,
  CommunityPost,
  CommunitySnapshot,
  DeveloperProject,
  LearningResource,
  MemberProfile,
  CuratedSite,
  DailyChallenge,
  InteractiveToolMeta,
  LabToolDefinition,
  LanguageGuide,
  ProjectIdea,
  RoadmapTrack,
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
  getProjectIdeas?(): readonly ProjectIdea[];
  getInteractiveTools?(): readonly InteractiveToolMeta[];
  getLabTools?(): readonly LabToolDefinition[];
  getLanguageGuides?(): readonly LanguageGuide[];
  getRoadmapTracks?(): readonly RoadmapTrack[];
  getDailyChallenges?(): readonly DailyChallenge[];
  getCuratedSites?(): readonly CuratedSite[];
}

