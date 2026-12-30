"use client";

import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "list" | "grid";

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const base =
    "inline-flex size-8 items-center justify-center rounded-md transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 outline-none";
  return (
    <div className="inline-flex gap-0.5 rounded-lg border bg-background p-0.5" role="group" aria-label="View mode">
      <button
        type="button"
        aria-pressed={value === "list"}
        aria-label="List view"
        onClick={() => onChange("list")}
        className={cn(base, value === "list" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        <List className="size-4" />
      </button>
      <button
        type="button"
        aria-pressed={value === "grid"}
        aria-label="Grid view"
        onClick={() => onChange("grid")}
        className={cn(base, value === "grid" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        <LayoutGrid className="size-4" />
      </button>
    </div>
  );
}
