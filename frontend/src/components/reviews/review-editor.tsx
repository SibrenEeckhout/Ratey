"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { RatingRing, ratingColor } from "@/components/shared/rating-ring";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteReview, useSaveReview } from "@/hooks/use-items";
import { reviewSchema, type ReviewValues } from "@/lib/schemas";
import type { Item } from "@/types/api";

function describe(score: number) {
  if (score >= 90) return "Outstanding";
  if (score >= 80) return "Great";
  if (score >= 70) return "Good";
  if (score >= 60) return "Decent";
  if (score >= 40) return "Mixed";
  if (score >= 20) return "Poor";
  return "Terrible";
}

export function ReviewEditor({ item }: { item: Item }) {
  const exists = !!item.review;
  const save = useSaveReview(item.id);
  const remove = useDeleteReview(item.id);

  const { control, register, handleSubmit, reset, watch, formState: { isDirty, errors } } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: item.review?.rating ?? 70, comment: item.review?.comment ?? "" },
  });
  const rating = watch("rating");
  const ratingValue = Number.isFinite(rating) ? rating : Number.NaN;

  useEffect(() => {
    reset({ rating: item.review?.rating ?? 70, comment: item.review?.comment ?? "" });
  }, [item.review?.rating, item.review?.comment, item.review?.updatedAt, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ data: values, exists });
      toast.success(exists ? "Review updated" : "Review saved");
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  const onRemove = async () => {
    try {
      await remove.mutateAsync();
      toast.success("Review removed");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border bg-card p-4 md:p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{exists ? "Your review" : "Rate this item"}</h2>
        {exists && item.review && (
          <span className="text-xs text-muted-foreground">
            Updated {new Date(item.review.updatedAt).toLocaleDateString()}
          </span>
        )}
      </div>

      <div className="flex items-center gap-5">
        <RatingRing value={ratingValue} size={84} strokeWidth={6} />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="rating-number">Score</Label>
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="rating"
              render={({ field }) => (
                <input
                  id="rating-number"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  inputMode="numeric"
                  autoComplete="off"
                  value={Number.isFinite(field.value) ? field.value : ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "") return field.onChange(Number.NaN);
                    const n = Math.round(Number(raw));
                    if (Number.isFinite(n)) field.onChange(Math.max(0, Math.min(100, n)));
                  }}
                  onBlur={() => {
                    if (!Number.isFinite(field.value)) field.onChange(item.review?.rating ?? 0);
                    field.onBlur();
                  }}
                  aria-invalid={!!errors.rating}
                  className="h-12 w-24 rounded-xl border bg-background px-3 text-center text-2xl font-semibold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              )}
            />
            <span className="text-lg text-muted-foreground">/ 100</span>
          </div>
          <p className="text-sm font-medium" style={{ color: ratingColor(ratingValue) }}>
            {Number.isFinite(ratingValue) ? describe(ratingValue) : "Enter a score from 0 to 100"}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="comment">
          Review <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea id="comment" rows={3} placeholder="What did you think?" {...register("comment")} />
      </div>

      <div className="flex items-center justify-between gap-2">
        {exists ? (
          <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={onRemove} disabled={remove.isPending}>
            {remove.isPending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Trash2 data-icon="inline-start" />}
            Remove review
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={save.isPending || (exists && !isDirty)}>
          {save.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
          {exists ? "Save changes" : "Save rating"}
        </Button>
      </div>
    </form>
  );
}
