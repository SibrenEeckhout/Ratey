"use client";

import { PackageOpen, Plus, SearchX } from "lucide-react";
import { useState } from "react";
import { Fab } from "@/components/layout/fab";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SearchInput } from "@/components/shared/search-input";
import { SortSelect } from "@/components/shared/sort-select";
import { SortableList } from "@/components/shared/sortable-list";
import { ViewToggle, type ViewMode } from "@/components/shared/view-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCategoryItems, useReorderItems } from "@/hooks/use-items";
import { cn } from "@/lib/utils";
import type { ItemFilter, ItemSort } from "@/types/api";
import { ItemCard } from "./item-card";
import { ItemFormDialog } from "./item-form-dialog";

const SORT_OPTIONS = [
  { value: "sortOrder", label: "Custom order" },
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Newest" },
  { value: "rating", label: "Highest rated" },
  { value: "ratedAt", label: "Recently rated" },
] as const satisfies readonly { value: ItemSort; label: string }[];

const FILTERS: { value: ItemFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rated", label: "Rated" },
  { value: "unrated", label: "Unrated" },
];

export function ItemList({ categoryId }: { categoryId: string }) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search);
  const [sort, setSort] = useState<ItemSort>("sortOrder");
  const [filter, setFilter] = useState<ItemFilter>("all");
  const [view, setView] = useState<ViewMode>("list");
  const [creating, setCreating] = useState(false);

  const params = {
    search: debounced || undefined,
    sort: sort === "sortOrder" ? undefined : sort,
    order: sort === "createdAt" ? ("desc" as const) : undefined,
    filter: filter === "all" ? undefined : filter,
  };
  const query = useCategoryItems(categoryId, params);
  const reorder = useReorderItems(categoryId);
  const items = query.data ?? [];
  const canReorder = sort === "sortOrder" && !debounced && filter === "all";
  const listClass = view === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" : "flex flex-col gap-2";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search items…" className="min-w-0 flex-1 basis-48" />
        <SortSelect value={sort} options={SORT_OPTIONS} onChange={setSort} className="hidden sm:inline-flex" />
        <ViewToggle value={view} onChange={setView} />
        <Button className="hidden md:inline-flex" onClick={() => setCreating(true)}>
          <Plus data-icon="inline-start" /> Add item
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <div className="inline-flex gap-0.5 rounded-lg border bg-background p-0.5" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                filter === f.value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <SortSelect value={sort} options={SORT_OPTIONS} onChange={setSort} className="sm:hidden" />
      </div>

      {query.isPending ? (
        <div className={listClass}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className={cn("rounded-xl", view === "grid" ? "aspect-[1/1.3]" : "h-16")} />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        debounced || filter !== "all" ? (
          <EmptyState icon={SearchX} title="No matches" description="Try a different search or filter." />
        ) : (
          <EmptyState
            icon={PackageOpen}
            title="No items yet"
            description="Add the first thing you want to rate in this category."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus data-icon="inline-start" /> Add item
              </Button>
            }
          />
        )
      ) : (
        <SortableList
          items={items}
          enabled={canReorder}
          layout={view}
          onReorder={(ids) => reorder.mutate(ids)}
          className={cn(listClass, query.isPlaceholderData && "opacity-60 transition-opacity")}
          renderItem={(item, handle) => <ItemCard item={item} layout={view} handle={handle} />}
        />
      )}

      <Fab label="Add new item" onClick={() => setCreating(true)} />
      <ItemFormDialog open={creating} onOpenChange={setCreating} categoryId={categoryId} />
    </div>
  );
}
