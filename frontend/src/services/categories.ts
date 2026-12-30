import { api } from "@/lib/api-client";
import type {
  Category,
  CategoryDetail,
  CategoryInput,
  CategorySort,
  Item,
  ItemFilter,
  ItemInput,
  ItemSort,
  SortOrder,
} from "@/types/api";

export interface CategoryListParams {
  search?: string;
  sort?: CategorySort;
  order?: SortOrder;
}

export interface ItemListParams {
  search?: string;
  sort?: ItemSort;
  order?: SortOrder;
  filter?: ItemFilter;
}

function qs(params: object) {
  const entries = Object.entries(params as Record<string, string | undefined>).filter(([, v]) => v !== undefined && v !== "");
  if (entries.length === 0) return "";
  return `?${new URLSearchParams(entries as [string, string][]).toString()}`;
}

export const categoriesService = {
  list: (params: CategoryListParams = {}) => api.get<Category[]>(`/categories${qs(params)}`),
  get: (id: string) => api.get<CategoryDetail>(`/categories/${id}`),
  create: (data: CategoryInput) => api.post<Category>("/categories", data),
  update: (id: string, data: Partial<CategoryInput>) => api.patch<CategoryDetail>(`/categories/${id}`, data),
  remove: (id: string) => api.delete<void>(`/categories/${id}`),
  reorder: (ids: string[]) => api.patch<{ ok: true }>("/categories/reorder", { ids }),
  listItems: (id: string, params: ItemListParams = {}) =>
    api.get<Item[]>(`/categories/${id}/items${qs(params)}`),
  createItem: (id: string, data: ItemInput) => api.post<Item>(`/categories/${id}/items`, data),
  reorderItems: (id: string, ids: string[]) =>
    api.patch<{ ok: true }>(`/categories/${id}/items/reorder`, { ids }),
};
