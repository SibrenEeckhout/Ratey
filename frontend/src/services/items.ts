import { api } from "@/lib/api-client";
import type { Item, ItemInput, ReviewInput } from "@/types/api";

export const itemsService = {
  get: (id: string) => api.get<Item>(`/items/${id}`),
  update: (id: string, data: Partial<ItemInput> & { categoryId?: string }) =>
    api.patch<Item>(`/items/${id}`, data),
  remove: (id: string) => api.delete<void>(`/items/${id}`),
  createReview: (id: string, data: ReviewInput) => api.post<Item>(`/items/${id}/review`, data),
  updateReview: (id: string, data: Partial<ReviewInput>) => api.patch<Item>(`/items/${id}/review`, data),
  removeReview: (id: string) => api.delete<void>(`/items/${id}/review`),
};
