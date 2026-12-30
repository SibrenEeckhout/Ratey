"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RatingRing } from "@/components/shared/rating-ring";
import { Thumb } from "@/components/shared/thumb";
import type { Item } from "@/types/api";

interface ItemCardProps {
  item: Item;
  layout: "list" | "grid";
  handle?: ReactNode;
}

export function ItemCard({ item, layout, handle }: ItemCardProps) {
  const href = `/items/${item.id}`;

  if (layout === "grid") {
    return (
      <div className="group relative overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md">
        <Link href={href} className="block outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Thumb
            src={item.imageUrl}
            alt=""
            className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.02]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
          />
          <div className="flex items-center gap-2 p-3">
            <p className="min-w-0 flex-1 truncate font-semibold">{item.name}</p>
            <RatingRing value={item.rating} size={34} />
          </div>
        </Link>
        {handle && <div className="absolute top-2 left-2 rounded-lg bg-background/85 backdrop-blur">{handle}</div>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border bg-card px-2 py-2 shadow-xs transition-colors hover:bg-muted/40">
      {handle}
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Thumb src={item.imageUrl} alt="" className="size-12 shrink-0 rounded-lg" sizes="48px" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.name}</p>
          {item.review?.comment ? (
            <p className="truncate text-xs text-muted-foreground">{item.review.comment}</p>
          ) : item.description ? (
            <p className="truncate text-xs text-muted-foreground">{item.description}</p>
          ) : null}
        </div>
        <RatingRing value={item.rating} size={34} />
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </div>
  );
}
