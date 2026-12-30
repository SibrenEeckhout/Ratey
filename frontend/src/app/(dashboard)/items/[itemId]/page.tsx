import { ItemDetail } from "@/components/items/item-detail";

export default async function ItemPage({ params }: PageProps<"/items/[itemId]">) {
  const { itemId } = await params;
  return <ItemDetail itemId={itemId} />;
}
