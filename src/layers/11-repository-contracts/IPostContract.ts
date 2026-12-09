import type {
  CreatePostPayload,
  PaginatedPostsResult,
  Post,
  PostListQuery,
  ReactionKind,
  ReactionToggleResult,
  ToggleReactionPayload,
  UpdatePostPayload,
} from '../08-domain';

export interface IPostContract {
  listPosts(query?: PostListQuery, accessToken?: string): Promise<PaginatedPostsResult>;
  searchPosts?(query: string, limit?: number, accessToken?: string): Promise<readonly Post[]>;
  getPostById(id: string, accessToken?: string): Promise<Post | null>;
  createPost(payload: CreatePostPayload, accessToken?: string): Promise<Post>;
  updatePost(id: string, payload: UpdatePostPayload, accessToken?: string): Promise<Post>;
  deletePost(id: string, accessToken?: string): Promise<boolean>;
}

export interface IReactionContract {
  addReaction(payload: ToggleReactionPayload, accessToken?: string): Promise<ReactionToggleResult>;
  removeReaction(payload: ToggleReactionPayload, accessToken?: string): Promise<ReactionToggleResult>;
  toggleReaction?(payload: ToggleReactionPayload, accessToken?: string): Promise<ReactionToggleResult>;
  listUserReactionIds?(kind: ReactionKind, accessToken?: string): Promise<readonly string[]>;
}
