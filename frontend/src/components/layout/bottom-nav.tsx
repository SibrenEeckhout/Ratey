"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** Mobile navigation. Hidden from the md breakpoint up. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/80 md:hidden"
      aria-label="Main"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                className="flex flex-col items-center gap-1 py-1 text-[11px] font-medium text-muted-foreground transition-colors"
              >
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full transition-all",
                    active ? "bg-primary text-primary-foreground scale-100" : "scale-95",
                  )}
                >
                  <Icon className={cn("size-5", active && "fill-current/10")} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
