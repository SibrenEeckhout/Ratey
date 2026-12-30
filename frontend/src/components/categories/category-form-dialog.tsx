"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ImageUpload } from "@/components/shared/image-upload";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateCategory, useUpdateCategory } from "@/hooks/use-categories";
import { useImageUpload } from "@/hooks/use-image-upload";
import { ApiError } from "@/lib/api-client";
import { categorySchema, type CategoryValues } from "@/lib/schemas";
import type { Category } from "@/types/api";

const PRESET_COLORS = ["#4f46e5", "#0891b2", "#059669", "#d97706", "#dc2626", "#db2777", "#7c3aed", "#475569"];

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  onSaved?: (category: Category) => void;
}

export function CategoryFormDialog({ open, onOpenChange, category, onSaved }: CategoryFormDialogProps) {
  const isEdit = !!category;
  const create = useCreateCategory();
  const update = useUpdateCategory(category?.id ?? "");
  const image = useImageUpload("categories", { key: category?.imageKey ?? null, url: category?.imageUrl ?? null });

  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "", color: null },
  });
  const { register, handleSubmit, reset, setValue, watch, setError, formState: { errors } } = form;
  const color = watch("color");

  useEffect(() => {
    if (open) {
      reset({ name: category?.name ?? "", description: category?.description ?? "", color: category?.color ?? null });
      void image.select(null);
      if (category?.imageKey) {
        // Restore existing image preview without re-uploading.
        image.restore(category.imageKey, category.imageUrl);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  const onSubmit = handleSubmit(async (values) => {
    if (image.uploading) return;
    const payload = { ...values, imageKey: image.key };
    try {
      const saved = isEdit ? await update.mutateAsync(payload) : await create.mutateAsync(payload);
      toast.success(isEdit ? "Category updated" : "Category created");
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
          <DialogTitle>{isEdit ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the details of this category." : "Group the things you want to rate."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField id="cat-name" label="Name" error={errors.name?.message}>
            <Input id="cat-name" placeholder="e.g. Movies" autoFocus aria-invalid={!!errors.name} {...register("name")} />
          </FormField>
          <FormField id="cat-desc" label={<>Description <span className="font-normal text-muted-foreground">(optional)</span></>} error={errors.description?.message}>
            <Textarea id="cat-desc" rows={2} placeholder="What goes in here?" {...register("description")} />
          </FormField>
          <ImageUpload previewUrl={image.previewUrl} uploading={image.uploading} error={image.error} onSelect={image.select} />
          <div className="space-y-1.5">
            <span className="text-sm font-medium">Accent color <span className="font-normal text-muted-foreground">(optional)</span></span>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setValue("color", color === c ? null : c, { shouldDirty: true })}
                  className="size-7 rounded-full border-2 transition-transform hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-ring aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
                  style={{ backgroundColor: c, borderColor: c }}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || image.uploading}>
              {busy && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {isEdit ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
