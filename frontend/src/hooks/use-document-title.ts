"use client";

import { useEffect } from "react";

/** Sets the tab title for client-rendered pages whose title depends on fetched data. */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} · Ratey`;
  }, [title]);
}
