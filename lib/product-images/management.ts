import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { PRODUCT_IMAGE_PLACEHOLDER } from '@/data/products';
import { IMAGE_BUCKET, type ManagedProduct, type SavedProductImage } from '@/lib/product-images';

type ProductRow = {
  id: number; name: string; card_name: string | null; brand: string; category: string;
  description: string; price_satang: number; status: ManagedProduct['status']; featured_rank: number | null;
  created_at: string; updated_at: string; image_version: number;
  product_images: { id: number; url: string; storage_path: string | null; sort_order: number }[];
};
export const productSelect = 'id,name,card_name,brand,category,description,price_satang,status,featured_rank,created_at,updated_at,image_version,product_images(id,url,storage_path,sort_order)';
export function managedProduct(row: ProductRow): ManagedProduct {
  const images: SavedProductImage[] = [...row.product_images].sort((a,b) => a.sort_order-b.sort_order)
    .map(i => ({ id: String(i.id), url: i.url, storagePath: i.storage_path }));
  return { id: row.id, name: row.name, cardName: row.card_name, brand: row.brand, category: row.category,
    description: row.description, priceSatang: Number(row.price_satang), status: row.status, featuredRank: row.featured_rank,
    image: images[0]?.url ?? PRODUCT_IMAGE_PLACEHOLDER, images, imageVersion: row.image_version,
    createdAt: row.created_at, updatedAt: row.updated_at };
}

// Only remove objects after a definite rollback / successful metadata commit.
// On transport uncertainty, leave objects for a later orphan audit: the save may
// have committed. Storage RLS additionally refuses deletion of referenced files.
export async function removeUnreferenced(client: SupabaseClient, paths: string[]): Promise<boolean> {
  if (!paths.length) return true;
  try { const { error } = await client.storage.from(IMAGE_BUCKET).remove(paths); return !error; }
  catch { return false; }
}
