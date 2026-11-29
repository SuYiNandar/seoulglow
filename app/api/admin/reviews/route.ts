import { requireAdminApi } from "@/lib/auth/dal";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { demoReviews, demoForProduct } from "@/lib/reviews/shared";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  try {
    const client = await createSupabaseServerClient();
    const rows = await client.from("reviews")
      .select("id,product_id,author_name,rating,comment,is_hidden,created_at,products(name)")
      .order("created_at", { ascending: false }).abortSignal(AbortSignal.timeout(10000));
    if (rows.error || !rows.data) throw new Error("Review directory unavailable");
    const products = await client.from("products").select("id,name").eq("status", "active").order("id");
    if (products.error || !products.data) throw new Error("Product directory unavailable");
    const samples = demoReviews();
    const additional = products.data.filter(product => !samples.some(review => review.productId === product.id))
      .flatMap(product => demoForProduct(product.id, product.name));
    return jsonNoStore({ ok: true, reviews: [
      ...rows.data.map(row => ({
        id: row.id, productId: row.product_id,
        productName: Array.isArray(row.products) ? row.products[0]?.name ?? "Product" : (row.products as { name: string } | null)?.name ?? "Product",
        authorName: row.author_name, rating: row.rating, comment: row.comment, isHidden: row.is_hidden,
        createdAt: row.created_at, source: "database",
      })), ...samples, ...additional,
    ] });
  } catch {
    return jsonNoStore({ ok: false, error: "Could not load reviews. Try again." }, 503);
  }
}
