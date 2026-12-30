"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { uploadImage, validateImageFile, type UploadScope } from "@/services/uploads";

export interface ImageUploadState {
  key: string | null;
  previewUrl: string | null;
  uploading: boolean;
  error: string | null;
}

/**
 * Manages picking + uploading a single image. Keeps a local object URL for instant preview
 * and exposes the storage key to submit with the form.
 */
export function useImageUpload(scope: UploadScope, initial: { key: string | null; url: string | null }) {
  const [state, setState] = useState<ImageUploadState>({
    key: initial.key,
    previewUrl: initial.url,
    uploading: false,
    error: null,
  });
  const objectUrl = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const revoke = () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  };

  useEffect(() => () => {
    revoke();
    abort.current?.abort();
  }, []);

  const select = useCallback(
    async (file: File | null) => {
      abort.current?.abort();
      revoke();
      if (!file) {
        setState({ key: null, previewUrl: null, uploading: false, error: null });
        return;
      }
      const invalid = validateImageFile(file);
      if (invalid) {
        setState((s) => ({ ...s, error: invalid }));
        return;
      }
      const url = URL.createObjectURL(file);
      objectUrl.current = url;
      setState({ key: null, previewUrl: url, uploading: true, error: null });
      const controller = new AbortController();
      abort.current = controller;
      try {
        const res = await uploadImage(file, scope, controller.signal);
        if (!controller.signal.aborted) setState({ key: res.key, previewUrl: url, uploading: false, error: null });
      } catch (e) {
        if (controller.signal.aborted) return;
        setState({ key: null, previewUrl: null, uploading: false, error: (e as Error).message || "Upload failed" });
      }
    },
    [scope],
  );

  const clear = useCallback(() => void select(null), [select]);

  /** Show an already-stored image (edit mode) without uploading anything. */
  const restore = useCallback((key: string | null, url: string | null) => {
    abort.current?.abort();
    revoke();
    setState({ key, previewUrl: url, uploading: false, error: null });
  }, []);

  return { ...state, select, clear, restore };
}
