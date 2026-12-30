"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCategories } from "@/hooks/use-categories";
import { useUpdateItem } from "@/hooks/use-items";
import { cn } from "@/lib/utils";
import type { Item } from "@/types/api";

interface MoveItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: Item;
}

export function MoveItemDialog({ open, onOpenChange, item }: MoveItemDialogProps) {
  const { data: categories = [], isPending } = useCategories();
  const update = useUpdateItem(item.id);
  const [target, setTarget] = useState<string | null>(null);
  const options = categories.filter((c) => c.id !== item.categoryId);

  const onMove = async () => {
    if (!target) return;
    try {
      await update.mutateAsync({ categoryId: target });
      toast.success("Item moved");
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="[overflow-wrap:anywhere]">Move “{item.name}”</DialogTitle>
          <DialogDescription>Choose the category to move this item to.</DialogDescription>
        </DialogHeader>
        <div className="max-h-72 space-y-1 overflow-y-auto" role="radiogroup">
          {isPending ? (
            <p className="py-4 text-center text-sm text-muted-foreground">Loading…</p>
          ) : options.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">You have no other categories yet.</p>
          ) : (
            options.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={target === c.id}
                onClick={() => setTarget(c.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  target === c.id ? "border-primary bg-primary/5" : "hover:bg-muted",
                )}
              >
                <span className="truncate font-medium">{c.name}</span>
                <span className="text-xs text-muted-foreground">{c.itemCount} items</span>
              </button>
            ))
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={update.isPending}>
            Cancel
          </Button>
          <Button onClick={onMove} disabled={!target || update.isPending}>
            {update.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
