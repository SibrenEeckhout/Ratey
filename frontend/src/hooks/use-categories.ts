"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { categoriesService, type CategoryListParams } from "@/services/categories";
import type { Category, CategoryInput } from "@/types/api";

export function useCategories(params: CategoryListParams = {}) {
  return useQuery({
    queryKey: queryKeys.categories.list(params),
    queryFn: () => categoriesService.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useCategory(id: string) {
  return useQuery({
    queryKey: queryKeys.categories.detail(id),
    queryFn: () => categoriesService.get(id),
    enabled: !!id,
  });
}

function useInvalidateCategories() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    void qc.invalidateQueries({ queryKey: queryKeys.dashboard });
    void qc.invalidateQueries({ queryKey: queryKeys.profile });
  };
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (data: CategoryInput) => categoriesService.create(data),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory(id: string) {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (data: Partial<CategoryInput>) => categoriesService.update(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (id: string) => categoriesService.remove(id),
    onSuccess: invalidate,
  });
}

export function useReorderCategories() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => categoriesService.reorder(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: queryKeys.categories.all });
      const key = queryKeys.categories.list({});
      const previous = qc.getQueryData<Category[]>(key);
      if (previous) {
        const byId = new Map(previous.map((c) => [c.id, c]));
        qc.setQueryData<Category[]>(
          key,
          ids.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })).filter(Boolean),
        );
      }
      return { previous };
    },
    onError: (_e, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKeys.categories.list({}), ctx.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}
