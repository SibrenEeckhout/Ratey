function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const env = {
  apiUrl: required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  storagePublicUrl: (process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL ?? "").replace(/\/+$/, ""),
} as const;
