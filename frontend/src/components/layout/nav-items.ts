import { Home, LayoutGrid, User, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/categories",
    label: "Categories",
    icon: LayoutGrid,
    match: (p) => p.startsWith("/categories") || p.startsWith("/items"),
  },
  { href: "/dashboard", label: "Home", icon: Home, match: (p) => p.startsWith("/dashboard") },
  { href: "/settings", label: "Account", icon: User, match: (p) => p.startsWith("/settings") },
];
