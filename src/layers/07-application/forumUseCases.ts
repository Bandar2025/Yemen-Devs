import type {
  Comment,
  CreateCommentPayload,
  CreatePostPayload,
  PaginatedPostsResult,
  Post,
  PostListQuery,
  ReactionToggleResult,
  ToggleReactionPayload,
  UpdatePostPayload,
} from '../08-domain';
import type {
  ICommentContract,
  IPostContract,
  IReactionContract,
} from '../11-repository-contracts';

export interface ForumUseCasesDeps {
  readonly postRepository: IPostContract;
  readonly commentRepository: ICommentContract;
  readonly reactionRepository: IReactionContract;
}

export class ForumUseCases {
  private readonly postRepository: IPostContract;
  private readonly commentRepository: ICommentContract;
  private readonly reactionRepository: IReactionContract;

  constructor(deps: ForumUseCasesDeps) {
    this.postRepository = deps.postRepository;
    this.commentRepository = deps.commentRepository;
    this.reactionRepository = deps.reactionRepository;
  }

  async listPosts(query: PostListQuery = {}, accessToken?: string): Promise<PaginatedPostsResult> {
    return this.postRepository.listPosts(query, accessToken);
  }

  async searchPosts(
    query: string,
    limit = 6,
    accessToken?: string,
  ): Promise<readonly Post[]> {
    const cleaned = query.trim();
    if (!cleaned) return [];
    if (this.postRepository.searchPosts) {
      return this.postRepository.searchPosts(cleaned, limit, accessToken);
    }
    const res = await this.postRepository.listPosts(
      { search: cleaned, limit, offset: 0 },
      accessToken,
    );
    return res.items;
  }

  async getPostById(id: string, accessToken?: string): Promise<Post | null> {
    return this.postRepository.getPostById(id, accessToken);
  }

  async createPost(payload: CreatePostPayload, accessToken?: string): Promise<Post> {
    return this.postRepository.createPost(payload, accessToken);
  }

  async updatePost(id: string, payload: UpdatePostPayload, accessToken?: string): Promise<Post> {
    return this.postRepository.updatePost(id, payload, accessToken);
  }

  async deletePost(id: string, accessToken?: string): Promise<boolean> {
    return this.postRepository.deletePost(id, accessToken);
  }

  async listComments(postId: string, accessToken?: string): Promise<readonly Comment[]> {
    return this.commentRepository.listCommentsByPostId(postId, accessToken);
  }

  async createComment(
    postId: string,
    payload: CreateCommentPayload,
    accessToken?: string,
  ): Promise<Comment> {
    return this.commentRepository.createComment(postId, payload, accessToken);
  }

  async deleteComment(commentId: string, accessToken?: string): Promise<boolean> {
    return this.commentRepository.deleteComment(commentId, accessToken);
  }

  async addReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    return this.reactionRepository.addReaction(payload, accessToken);
  }

  async removeReaction(
    payload: ToggleReactionPayload,
    accessToken?: string,
  ): Promise<ReactionToggleResult> {
    return this.reactionRepository.removeReaction(payload, accessToken);
  }
}
