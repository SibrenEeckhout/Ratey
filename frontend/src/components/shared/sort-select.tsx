"use client";

import { ArrowDownUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SortOption<T extends string> {
  value: T;
  label: string;
}

interface SortSelectProps<T extends string> {
  value: T;
  options: readonly SortOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function SortSelect<T extends string>({ value, options, onChange, className }: SortSelectProps<T>) {
  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <ArrowDownUp className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 appearance-none rounded-lg border bg-background pl-8 pr-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
