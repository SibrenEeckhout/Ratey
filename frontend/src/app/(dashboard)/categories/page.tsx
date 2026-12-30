import type { Metadata } from "next";
import { CategoryList } from "@/components/categories/category-list";
import { MobileHeader } from "@/components/layout/mobile-header";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <MobileHeader title="Categories" />
      <PageContainer className="space-y-6">
        <PageHeader title="Categories" description="Create categories to group your reviews." className="max-md:hidden" />
        <p className="text-sm text-muted-foreground md:hidden">Create categories to group your reviews.</p>
        <CategoryList />
      </PageContainer>
    </>
  );
}
