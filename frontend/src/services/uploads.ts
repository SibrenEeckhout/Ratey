import { api } from "@/lib/api-client";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/constants";
import type { PresignResponse } from "@/types/api";

export type UploadScope = "categories" | "items";

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Only JPEG, PNG, WebP or GIF images are allowed";
  if (file.size > MAX_IMAGE_BYTES) return `Image must be smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB`;
  return null;
}

/**
 * Uploads an image straight to object storage via a presigned URL.
 * Resolves with the storage key to persist on the category/item.
 */
export async function uploadImage(file: File, scope: UploadScope, signal?: AbortSignal): Promise<PresignResponse> {
  const presigned = await api.post<PresignResponse>("/uploads/presign", {
    scope,
    contentType: file.type,
    size: file.size,
  });

  const res = await fetch(presigned.url, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
    signal,
  });
  if (!res.ok) throw new Error(`Upload failed (${res.status})`);
  return presigned;
}
