import type { CategoryListParams, ItemListParams } from "@/services/categories";

export const queryKeys = {
  auth: ["auth"] as const,
  profile: ["profile"] as const,
  dashboard: ["dashboard"] as const,
  categories: {
    all: ["categories"] as const,
    list: (params: CategoryListParams = {}) => ["categories", "list", params] as const,
    detail: (id: string) => ["categories", "detail", id] as const,
    items: (id: string, params: ItemListParams = {}) => ["categories", id, "items", params] as const,
  },
  items: {
    detail: (id: string) => ["items", id] as const,
  },
};
