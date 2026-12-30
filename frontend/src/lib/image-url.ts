import { env } from "./env";

/** Resolves an object-storage key to a public URL; returns null when there is no image. */
export function imageUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (/^https?:\/\//.test(key)) return key;
  return `${env.storagePublicUrl}/${key}`;
}
