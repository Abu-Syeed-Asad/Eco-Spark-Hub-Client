import type { Post, PostStatus, PostType } from "./post";

export type { PostStatus, PostType };

export type DashboardPost = Post;

export interface AdminDashboardPostStats {
  ApprovedPost?: number;
  countDraftedPost?: number;
  freePost?: number;
  paidPost?: number;
  totalPost?: number;
}

export interface AdminDashboardResponse {
  adminDashboardPost: AdminDashboardPostStats;
}

export interface UserDashboardPostStats {
  countApprovedPost?: number | unknown[];
  approvedPost?: number | unknown[];
  ApprovedPost?: number | unknown[];
  countDraftedPost?: number | unknown[];
  draftedPost?: number | unknown[];
  DraftedPost?: number | unknown[];
  countfreePost?: number | unknown[];
  freePost?: number | unknown[];
  countPaidPost?: number | unknown[];
  paidPost?: number | unknown[];
  totalPost?: number;
}

export interface UserDashboardResponse {
  UserDashBoardPost?: UserDashboardPostStats;
  userDashboardPost?: UserDashboardPostStats;
}
