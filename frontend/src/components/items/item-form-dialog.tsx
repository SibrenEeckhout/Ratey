"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { ImageUpload } from "@/components/shared/image-upload";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useImageUpload } from "@/hooks/use-image-upload";
import { useCreateItem, useUpdateItem } from "@/hooks/use-items";
import { ApiError } from "@/lib/api-client";
import { itemSchema, type ItemValues } from "@/lib/schemas";
import type { Item } from "@/types/api";

interface ItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryId: string;
  item?: Item | null;
  onSaved?: (item: Item) => void;
}

export function ItemFormDialog({ open, onOpenChange, categoryId, item, onSaved }: ItemFormDialogProps) {
  const isEdit = !!item;
  const create = useCreateItem(categoryId);
  const update = useUpdateItem(item?.id ?? "");
  const image = useImageUpload("items", { key: item?.imageKey ?? null, url: item?.imageUrl ?? null });

  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    if (open) {
      reset({ name: item?.name ?? "", description: item?.description ?? "" });
      image.restore(item?.imageKey ?? null, item?.imageUrl ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id]);

  const onSubmit = handleSubmit(async (values) => {
    if (image.uploading) return;
    const payload = { ...values, imageKey: image.key };
    try {
      const saved = isEdit ? await update.mutateAsync(payload) : await create.mutateAsync(payload);
      toast.success(isEdit ? "Item updated" : "Item added");
      onOpenChange(false);
      onSaved?.(saved);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setError("name", { message: e.message });
      else toast.error((e as Error).message);
    }
  });

  const busy = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit item" : "New item"}</DialogTitle>
          <DialogDescription>{isEdit ? "Update the details of this item." : "Add something to rate."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField id="item-name" label="Name" error={errors.name?.message}>
            <Input id="item-name" placeholder="e.g. Interstellar" autoFocus aria-invalid={!!errors.name} {...register("name")} />
          </FormField>
          <FormField id="item-desc" label={<>Description <span className="font-normal text-muted-foreground">(optional)</span></>} error={errors.description?.message}>
            <Textarea id="item-desc" rows={2} {...register("description")} />
          </FormField>
          <ImageUpload previewUrl={image.previewUrl} uploading={image.uploading} error={image.error} onSelect={image.select} aspect="square" />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || image.uploading}>
              {busy && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {isEdit ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
