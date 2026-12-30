"use client";

import { FolderInput, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { MobileHeader } from "@/components/layout/mobile-header";
import { PageContainer } from "@/components/layout/page-container";
import { ReviewEditor } from "@/components/reviews/review-editor";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { useDeleteItem, useItem } from "@/hooks/use-items";
import { ItemFormDialog } from "./item-form-dialog";
import { MoveItemDialog } from "./move-item-dialog";

export function ItemDetail({ itemId }: { itemId: string }) {
  const router = useRouter();
  const query = useItem(itemId);
  const remove = useDeleteItem();
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const item = query.data;
  useDocumentTitle(item?.name);

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Item options" />}>
        <MoreVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setEditing(true)}>
          <Pencil /> Edit item
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setMoving(true)}>
          <FolderInput /> Move to category
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(true)}>
          <Trash2 /> Delete item
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const onDelete = async () => {
    if (!item) return;
    try {
      await remove.mutateAsync(item.id);
      toast.success("Item deleted");
      router.replace(`/categories/${item.categoryId}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <MobileHeader title={item?.name ?? "Item"} backHref={item ? `/categories/${item.categoryId}` : "/categories"} actions={item && menu} />
      <PageContainer className="space-y-6">
        {query.isPending ? (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <Skeleton className="aspect-square rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        ) : query.isError || !item ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Item not available" />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
            <section className="min-w-0 space-y-4">
              <Thumb src={item.imageUrl} alt="" className="aspect-square w-full rounded-2xl" sizes="(max-width: 768px) 100vw, 400px" priority />
              <div className="hidden items-start justify-between gap-2 md:flex">
                <div className="min-w-0">
                  <Link href={`/categories/${item.categoryId}`} className="line-clamp-1 text-xs font-medium text-muted-foreground break-all hover:text-foreground">
                    {item.category.name}
                  </Link>
                  <h1 className="text-2xl font-semibold tracking-tight break-words [overflow-wrap:anywhere]">{item.name}</h1>
                </div>
                {menu}
              </div>
              <div className="md:hidden">
                <Link href={`/categories/${item.categoryId}`} className="line-clamp-1 text-xs font-medium text-muted-foreground break-all">
                  {item.category.name}
                </Link>
                <h1 className="text-xl font-semibold tracking-tight break-words [overflow-wrap:anywhere]">{item.name}</h1>
              </div>
              {item.description && <p className="text-sm whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">{item.description}</p>}
            </section>
            <ReviewEditor item={item} />
          </div>
        )}
      </PageContainer>

      {item && (
        <>
          <ItemFormDialog open={editing} onOpenChange={setEditing} categoryId={item.categoryId} item={item} />
          <MoveItemDialog open={moving} onOpenChange={setMoving} item={item} />
          <ConfirmDialog
            open={deleting}
            onOpenChange={setDeleting}
            title={`Delete “${item.name}”?`}
            description="This removes the item and its rating. This cannot be undone."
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
