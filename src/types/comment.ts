export interface CommentAuthor {
  id: string;
  name: string;
  image: string | null;
}

export interface CommentItem {
  id: string;
  postId: string;
  userId: string;
  parentId?: string | null;
  content: string;
  createdAt: string;
  updatedAt?: string;
  user: CommentAuthor;
  replies?: CommentItem[];
}

export interface CommentPage {
  comments: CommentItem[];
  total: number;
  totalCount?: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface CreateCommentPayload {
  postId: string;
  content: string;
  parentId?: string;
}
