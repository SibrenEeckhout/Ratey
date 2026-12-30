"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface MobileHeaderProps {
  title: string;
  backHref?: string;
  actions?: ReactNode;
}

/** Compact top bar for small screens. */
export function MobileHeader({ title, backHref, actions }: MobileHeaderProps) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-background/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      {backHref !== undefined && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back"
          onClick={() => (backHref ? router.push(backHref) : router.back())}
        >
          <ChevronLeft className="size-5" />
        </Button>
      )}
      <h1 className="min-w-0 flex-1 truncate px-2 text-lg font-semibold">{title}</h1>
      {actions && <div className="flex items-center gap-1">{actions}</div>}
    </header>
  );
}
