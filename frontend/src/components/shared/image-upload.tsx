"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MAX_IMAGE_BYTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  label?: string;
  previewUrl: string | null;
  uploading: boolean;
  error: string | null;
  onSelect: (file: File | null) => void;
  aspect?: "square" | "video";
  className?: string;
}

export function ImageUpload({
  label = "Image",
  previewUrl,
  uploading,
  error,
  onSelect,
  aspect = "video",
  className,
}: ImageUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>
          {label} <span className="font-normal text-muted-foreground">(optional, under {MAX_IMAGE_BYTES / 1024 / 1024} MB)</span>
        </Label>
        {previewUrl && !uploading && (
          <Button type="button" variant="ghost" size="xs" onClick={() => onSelect(null)}>
            <Trash2 data-icon="inline-start" /> Remove
          </Button>
        )}
      </div>

      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-dashed bg-muted/40 transition-colors",
          aspect === "video" ? "aspect-video" : "aspect-square max-w-48",
          !previewUrl && "hover:bg-muted/70",
          error && "border-destructive",
        )}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt=""
            fill
            unoptimized={previewUrl.startsWith("blob:")}
            sizes="(max-width: 640px) 100vw, 400px"
            className="object-cover"
          />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ImagePlus className="size-6" />
            Choose an image
          </button>
        )}

        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {previewUrl && !uploading && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute right-2 bottom-2 rounded-md bg-background/90 px-2 py-1 text-xs font-medium shadow-sm hover:bg-background"
          >
            Change
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => {
          onSelect(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
