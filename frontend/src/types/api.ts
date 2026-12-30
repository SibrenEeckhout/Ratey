export interface AuthUser {
  id: string;
  email: string;
  username: string;
}

export interface Profile extends AuthUser {
  createdAt: string;
  updatedAt: string;
  counts: { categories: number; items: number; reviews: number };
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  itemCount: number;
  ratedCount: number;
  averageRating: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDetail extends Category {
  stats: {
    itemCount: number;
    ratedCount: number;
    unratedCount: number;
    averageRating: number | null;
    highestRating: number | null;
    lowestRating: number | null;
    topItem: { id: string; name: string; rating: number } | null;
  };
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Item {
  id: string;
  categoryId: string;
  category: { id: string; name: string };
  name: string;
  description: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  rating: number | null;
  review: Review | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardItem {
  id: string;
  name: string;
  imageUrl: string | null;
  category: { id: string; name: string };
  rating: number | null;
  createdAt?: string;
  ratedAt?: string;
}

export interface Dashboard {
  user: { username: string; createdAt: string };
  stats: {
    categories: number;
    items: number;
    reviews: number;
    unratedItems: number;
    averageRating: number | null;
  };
  recentItems: DashboardItem[];
  recentlyRated: DashboardItem[];
  topRated: DashboardItem[];
}

export type CategorySort = "sortOrder" | "name" | "createdAt" | "averageRating" | "itemCount";
export type ItemSort = "sortOrder" | "name" | "createdAt" | "rating" | "ratedAt";
export type ItemFilter = "all" | "rated" | "unrated";
export type SortOrder = "asc" | "desc";

export interface CategoryInput {
  name: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
  imageKey?: string | null;
}

export interface ItemInput {
  name: string;
  description?: string | null;
  imageKey?: string | null;
}

export interface ReviewInput {
  rating: number;
  comment?: string | null;
}

export interface PresignResponse {
  url: string;
  key: string;
  expiresIn: number;
  publicUrl: string;
}
