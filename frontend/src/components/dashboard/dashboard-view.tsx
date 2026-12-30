"use client";

import { FolderOpen, Layers, Plus, Star, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { MobileHeader } from "@/components/layout/mobile-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { RatingRing } from "@/components/shared/rating-ring";
import { Thumb } from "@/components/shared/thumb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard } from "@/hooks/use-dashboard";
import type { DashboardItem } from "@/types/api";

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function StatCard({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3 md:p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className="text-xl font-semibold tabular-nums leading-tight md:text-2xl">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function ItemRow({ item, meta }: { item: DashboardItem; meta?: string }) {
  return (
    <Link href={`/items/${item.id}`} className="flex min-w-0 items-center gap-3 rounded-xl border bg-card px-2 py-2 transition-colors hover:bg-muted/40">
      <Thumb src={item.imageUrl} alt="" className="size-11 shrink-0 rounded-lg" sizes="44px" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {item.category.name}
          {meta ? ` · ${meta}` : ""}
        </p>
      </div>
      <RatingRing value={item.rating} size={32} />
    </Link>
  );
}

function Section({ title, items, emptyText, meta }: { title: string; items: DashboardItem[]; emptyText: string; meta?: (i: DashboardItem) => string | undefined }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((i) => (
            <ItemRow key={`${title}-${i.id}`} item={i} meta={meta?.(i)} />
          ))}
        </div>
      )}
    </section>
  );
}

const relative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  return new Date(iso).toLocaleDateString();
};

export function DashboardView() {
  const query = useDashboard();
  const data = query.data;

  return (
    <>
      <MobileHeader title="Home" />
      <PageContainer className="space-y-8">
        {query.isPending ? (
          <div className="space-y-6">
            <Skeleton className="h-9 w-56" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : query.isError || !data ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] md:text-3xl">
                  {greeting()}, {data.user.username}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {data.stats.unratedItems > 0
                    ? `You have ${data.stats.unratedItems} ${data.stats.unratedItems === 1 ? "item" : "items"} waiting for a rating.`
                    : data.stats.items > 0
                      ? "Everything is rated. Nice."
                      : "Start by creating a category."}
                </p>
              </div>
              <Button render={<Link href="/categories" />} nativeButton={false} className="hidden md:inline-flex">
                <Plus data-icon="inline-start" /> New category
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard label="Categories" value={data.stats.categories} icon={<FolderOpen className="size-4" />} />
              <StatCard label="Items" value={data.stats.items} icon={<Layers className="size-4" />} />
              <StatCard label="Reviews" value={data.stats.reviews} icon={<Star className="size-4" />} />
              <StatCard
                label="Average rating"
                value={data.stats.averageRating === null ? "–" : data.stats.averageRating.toFixed(1)}
                icon={<Trophy className="size-4" />}
              />
            </div>

            {data.stats.categories === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="Nothing here yet"
                description="Create a category, add a few items and give them a score."
                action={
                  <Button render={<Link href="/categories" />} nativeButton={false}>
                    <Plus data-icon="inline-start" /> Create a category
                  </Button>
                }
              />
            ) : (
              <>
                <Section title="Top rated" items={data.topRated} emptyText="Rate a few items to see your favourites here." />
                <Section title="Recently rated" items={data.recentlyRated} emptyText="No ratings yet." meta={(i) => (i.ratedAt ? relative(i.ratedAt) : undefined)} />
                <Section title="Recently added" items={data.recentItems} emptyText="No items yet." meta={(i) => (i.createdAt ? relative(i.createdAt) : undefined)} />
              </>
            )}
          </>
        )}
      </PageContainer>
    </>
  );
}
