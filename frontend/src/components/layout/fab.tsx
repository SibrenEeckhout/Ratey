"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface FabProps {
  label: string;
  onClick: () => void;
  className?: string;
}

/** Floating "add" button for mobile, sitting above the bottom nav. */
export function Fab({ label, onClick, className }: FabProps) {
  return (
    <div className={cn("fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center md:hidden", className)}>
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95"
      >
        <Plus className="size-6" />
      </button>
      <span className="mt-1 text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}
