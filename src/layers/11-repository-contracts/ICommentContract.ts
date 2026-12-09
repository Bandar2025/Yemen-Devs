import type { Comment, CreateCommentPayload } from '../08-domain';

export interface ICommentContract {
  listCommentsByPostId(postId: string, accessToken?: string): Promise<readonly Comment[]>;
  createComment(
    postId: string,
    payload: CreateCommentPayload,
    accessToken?: string,
  ): Promise<Comment>;
  deleteComment(commentId: string, accessToken?: string): Promise<boolean>;
}
