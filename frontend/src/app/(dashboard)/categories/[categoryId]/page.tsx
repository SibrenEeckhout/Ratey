import { CategoryDetail } from "@/components/categories/category-detail";

export default async function CategoryPage({ params }: PageProps<"/categories/[categoryId]">) {
  const { categoryId } = await params;
  return <CategoryDetail categoryId={categoryId} />;
}
