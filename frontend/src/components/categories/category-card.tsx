"use client";

import { ChevronRight, MoreVertical, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RatingRing } from "@/components/shared/rating-ring";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Category } from "@/types/api";

interface CategoryCardProps {
  category: Category;
  layout: "list" | "grid";
  handle?: ReactNode;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
}

function CardMenu({ category, onEdit, onDelete }: Pick<CategoryCardProps, "category" | "onEdit" | "onDelete">) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Options for ${category.name}`} />}
        onClick={(e) => e.stopPropagation()}
      >
        <MoreVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => onEdit(category)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onDelete(category)}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function CategoryCard({ category, layout, handle, onEdit, onDelete }: CategoryCardProps) {
  const href = `/categories/${category.id}`;
  const meta = `${category.itemCount} ${category.itemCount === 1 ? "item" : "items"}`;

  if (layout === "grid") {
    return (
      <div className="group relative overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md">
        <Link href={href} className="block outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Thumb
            src={category.imageUrl}
            alt=""
            color={category.color}
            className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.02]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
          />
          <div className="flex items-center gap-2 p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{category.name}</p>
              <p className="truncate text-xs text-muted-foreground">{meta}</p>
            </div>
            <RatingRing value={category.averageRating} size={34} />
          </div>
        </Link>
        <div className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-background/85 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus-within:opacity-100 md:opacity-0 max-md:opacity-100">
          {handle}
          <CardMenu category={category} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-2 rounded-xl border bg-card px-2 py-2 shadow-xs transition-colors hover:bg-muted/40">
      {handle}
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Thumb src={category.imageUrl} alt="" color={category.color} className="size-12 shrink-0 rounded-lg" sizes="48px" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{category.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {meta}
            {category.description ? ` · ${category.description}` : ""}
          </p>
        </div>
        <RatingRing value={category.averageRating} size={34} />
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <CardMenu category={category} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
}
