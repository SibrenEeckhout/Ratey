"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { categoriesService, type ItemListParams } from "@/services/categories";
import { itemsService } from "@/services/items";
import type { Item, ItemInput, ReviewInput } from "@/types/api";

export function useCategoryItems(categoryId: string, params: ItemListParams = {}) {
  return useQuery({
    queryKey: queryKeys.categories.items(categoryId, params),
    queryFn: () => categoriesService.listItems(categoryId, params),
    enabled: !!categoryId,
    placeholderData: (prev) => prev,
  });
}

export function useItem(id: string) {
  return useQuery({
    queryKey: queryKeys.items.detail(id),
    queryFn: () => itemsService.get(id),
    enabled: !!id,
  });
}

function useInvalidateItems() {
  const qc = useQueryClient();
  return (item?: Item | null, extraCategoryId?: string) => {
    void qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    void qc.invalidateQueries({ queryKey: queryKeys.profile });
    if (item) qc.setQueryData(queryKeys.items.detail(item.id), item);
    if (extraCategoryId) void qc.invalidateQueries({ queryKey: queryKeys.categories.detail(extraCategoryId) });
  };
}

export function useCreateItem(categoryId: string) {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: (data: ItemInput) => categoriesService.createItem(categoryId, data),
    onSuccess: (item) => invalidate(item),
  });
}

export function useUpdateItem(id: string) {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: (data: Partial<ItemInput> & { categoryId?: string }) => itemsService.update(id, data),
    onSuccess: (item) => invalidate(item),
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: (id: string) => itemsService.remove(id),
    onSuccess: (_d, id) => {
      qc.removeQueries({ queryKey: queryKeys.items.detail(id) });
      invalidate();
    },
  });
}

export function useSaveReview(itemId: string) {
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: ({ data, exists }: { data: ReviewInput; exists: boolean }) =>
      exists ? itemsService.updateReview(itemId, data) : itemsService.createReview(itemId, data),
    onSuccess: (item) => invalidate(item),
  });
}

export function useDeleteReview(itemId: string) {
  const qc = useQueryClient();
  const invalidate = useInvalidateItems();
  return useMutation({
    mutationFn: () => itemsService.removeReview(itemId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.items.detail(itemId) });
      invalidate();
    },
  });
}

export function useReorderItems(categoryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => categoriesService.reorderItems(categoryId, ids),
    onMutate: async (ids) => {
      const key = queryKeys.categories.items(categoryId, {});
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Item[]>(key);
      if (previous) {
        const byId = new Map(previous.map((i) => [i.id, i]));
        qc.setQueryData<Item[]>(key, ids.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })));
      }
      return { previous, key };
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: [...queryKeys.categories.all, categoryId] }),
  });
}
