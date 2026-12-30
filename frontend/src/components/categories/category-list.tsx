"use client";

import { FolderOpen, Plus, SearchX } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SearchInput } from "@/components/shared/search-input";
import { SortSelect } from "@/components/shared/sort-select";
import { SortableList } from "@/components/shared/sortable-list";
import { ViewToggle, type ViewMode } from "@/components/shared/view-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useDeleteCategory, useReorderCategories } from "@/hooks/use-categories";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import type { Category, CategorySort } from "@/types/api";
import { CategoryCard } from "./category-card";
import { CategoryFormDialog } from "./category-form-dialog";
import { Fab } from "@/components/layout/fab";

const SORT_OPTIONS = [
  { value: "sortOrder", label: "Custom order" },
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Newest" },
  { value: "averageRating", label: "Rating" },
  { value: "itemCount", label: "Most items" },
] as const satisfies readonly { value: CategorySort; label: string }[];

/** View preference persisted in localStorage, read via useSyncExternalStore to stay hydration-safe. */
function usePersistedView(key: string, fallback: ViewMode) {
  const view = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      window.addEventListener("ratey:view", cb);
      return () => {
        window.removeEventListener("storage", cb);
        window.removeEventListener("ratey:view", cb);
      };
    },
    () => {
      const stored = window.localStorage.getItem(key);
      return stored === "list" || stored === "grid" ? stored : fallback;
    },
    () => fallback,
  );
  const update = (v: ViewMode) => {
    window.localStorage.setItem(key, v);
    window.dispatchEvent(new Event("ratey:view"));
  };
  return [view, update] as const;
}

export function CategoryList() {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search);
  const [sort, setSort] = useState<CategorySort>("sortOrder");
  const [view, setView] = usePersistedView("ratey:categories:view", "list");
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const params = { search: debounced || undefined, sort: sort === "sortOrder" ? undefined : sort };
  const query = useCategories(params);
  const reorder = useReorderCategories();
  const remove = useDeleteCategory();

  const canReorder = sort === "sortOrder" && !debounced;
  const categories = query.data ?? [];

  const onDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success(`Deleted “${deleting.name}”`);
      setDeleting(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const listClass = view === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" : "flex flex-col gap-2";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search categories…" className="min-w-0 flex-1 basis-48" />
        <SortSelect value={sort} options={SORT_OPTIONS} onChange={setSort} className="hidden sm:inline-flex" />
        <ViewToggle value={view} onChange={setView} />
        <Button className="hidden md:inline-flex" onClick={() => setCreating(true)}>
          <Plus data-icon="inline-start" /> New category
        </Button>
      </div>
      <SortSelect value={sort} options={SORT_OPTIONS} onChange={setSort} className="sm:hidden" />

      {query.isPending ? (
        <div className={listClass}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={cn("rounded-xl", view === "grid" ? "aspect-[4/3.9]" : "h-16")} />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : categories.length === 0 ? (
        debounced ? (
          <EmptyState icon={SearchX} title="No matches" description={`Nothing matches “${debounced}”.`} />
        ) : (
          <EmptyState
            icon={FolderOpen}
            title="No categories yet"
            description="Create your first category to start rating things."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus data-icon="inline-start" /> New category
              </Button>
            }
          />
        )
      ) : (
        <SortableList
          items={categories}
          enabled={canReorder}
          layout={view}
          onReorder={(ids) => reorder.mutate(ids)}
          className={cn(listClass, query.isPlaceholderData && "opacity-60 transition-opacity")}
          renderItem={(c, handle) => (
            <CategoryCard category={c} layout={view} handle={handle} onEdit={setEditing} onDelete={setDeleting} />
          )}
        />
      )}

      <Fab label="Add new category" onClick={() => setCreating(true)} />

      <CategoryFormDialog open={creating} onOpenChange={setCreating} />
      <CategoryFormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} category={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.name}”?`}
        description={
          deleting?.itemCount
            ? `This removes the category and its ${deleting.itemCount} ${deleting.itemCount === 1 ? "item" : "items"} with their ratings. This cannot be undone.`
            : "This cannot be undone."
        }
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={onDelete}
      />
    </div>
  );
}
