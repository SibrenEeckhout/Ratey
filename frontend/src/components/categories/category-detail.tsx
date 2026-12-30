"use client";

import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ItemList } from "@/components/items/item-list";
import { MobileHeader } from "@/components/layout/mobile-header";
import { PageContainer } from "@/components/layout/page-container";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { RatingRing } from "@/components/shared/rating-ring";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategory, useDeleteCategory } from "@/hooks/use-categories";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { CategoryFormDialog } from "./category-form-dialog";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border bg-card px-3 py-2">
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function CategoryDetail({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const query = useCategory(categoryId);
  const remove = useDeleteCategory();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const category = query.data;
  useDocumentTitle(category?.name);

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Category options" />}>
        <MoreVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setEditing(true)}>
          <Pencil /> Edit category
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(true)}>
          <Trash2 /> Delete category
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const onDelete = async () => {
    try {
      await remove.mutateAsync(categoryId);
      toast.success("Category deleted");
      router.replace("/categories");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <MobileHeader title={category?.name ?? "Category"} backHref="/categories" actions={category && menu} />
      <PageContainer className="space-y-6">
        {query.isPending ? (
          <div className="space-y-4">
            <Skeleton className="h-28 rounded-2xl" />
            <div className="grid grid-cols-3 gap-2"><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
          </div>
        ) : query.isError || !category ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Category not available" />
        ) : (
          <>
            <section className="flex items-center gap-4 rounded-2xl border bg-card p-4 md:p-5">
              <Thumb src={category.imageUrl} alt="" color={category.color} className="size-20 shrink-0 rounded-xl md:size-24" sizes="96px" priority />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h1 className="line-clamp-2 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] md:text-2xl">{category.name}</h1>
                    {category.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{category.description}</p>}
                  </div>
                  <div className="hidden md:block">{menu}</div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <RatingRing value={category.stats.averageRating} size={44} />
                  <div className="text-sm">
                    <p className="font-medium">{category.stats.averageRating === null ? "No ratings yet" : "Average rating"}</p>
                    <p className="text-muted-foreground">
                      {category.stats.ratedCount} of {category.stats.itemCount} rated
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {category.stats.ratedCount > 0 && (
              <section className="grid grid-cols-3 gap-2">
                <Stat label="Highest" value={category.stats.highestRating ?? "–"} />
                <Stat label="Lowest" value={category.stats.lowestRating ?? "–"} />
                <Stat label="Unrated" value={category.stats.unratedCount} />
              </section>
            )}

            <ItemList categoryId={categoryId} />
          </>
        )}
      </PageContainer>

      {category && (
        <>
          <CategoryFormDialog open={editing} onOpenChange={setEditing} category={category} />
          <ConfirmDialog
            open={deleting}
            onOpenChange={setDeleting}
            title={`Delete “${category.name}”?`}
            description={`This removes the category and its ${category.stats.itemCount} items with their ratings. This cannot be undone.`}
            confirmLabel="Delete"
            destructive
            loading={remove.isPending}
            onConfirm={onDelete}
          />
        </>
      )}
    </>
  );
}
