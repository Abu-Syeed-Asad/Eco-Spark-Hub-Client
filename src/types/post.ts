export type PostStatus = "DRAFT" | "APPROVED" | "REJECTED" | "UNPAID" | "DELETED";

export type PostType = "FREE" | "PAID" | "UNPAID";

export interface PostCategory {
  id: string;
  title?: string;
  name?: string;
}

export interface PostAuthor {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  image?: string | null;
}

export interface Post {
  id: string;
  title: string;
  description: string;
  photo: string;
  postType: PostType;
  taka: number;
  status: PostStatus;
  categoryId: string;
  userId?: string;
  category?: PostCategory;
  user?: PostAuthor;
  isPaid?: boolean;
  paymentUrl?: string | null;
  commentCount?: number;
  _count?: {
    comments?: number;
  };
  createdAt: string;
  updatedAt?: string;
}
