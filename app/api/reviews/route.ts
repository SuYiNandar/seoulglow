import { getAuthContext } from "@/lib/auth/dal";
import { rejectCrossOriginRequest, readJsonObject } from "@/lib/auth/api-request";
import { jsonNoStore } from "@/lib/http/no-store";
import { publicImageClient } from "@/lib/product-images/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publicDemoReviews } from "@/lib/reviews/shared";

const fields = "id,product_id,user_id,author_name,rating,comment,is_hidden,created_at,updated_at";
const validId = (id: unknown): id is number => typeof id === "number" && Number.isSafeInteger(id) && id > 0;

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("productId");
  const productId = Number(raw);
  if (!raw || !/^[1-9]\d*$/.test(raw) || !validId(productId)) return jsonNoStore({ error: "Invalid product." }, 400);
  try {
    const auth = await getAuthContext();
    if (auth.status === "error") return jsonNoStore({ error: "Review service is temporarily unavailable." }, 503);
    const viewerId = auth.status === "authenticated" ? auth.user.id : null;
    const client = publicImageClient(); // Never use admin visibility for the public feed.
    const product = await client.from("products").select("id,name").eq("id", productId).eq("status", "active").maybeSingle();
    if (product.error) throw new Error("Product unavailable");
    if (!product.data) return jsonNoStore({ error: "Product unavailable." }, 404);
    const visible = await client.from("reviews").select(fields).eq("product_id", productId)
      .eq("is_hidden", false).order("created_at", { ascending: false });
    if (visible.error || !visible.data) throw new Error("Reviews unavailable");
    const rows = [...visible.data];
    if (viewerId) {
      const own = await (await createSupabaseServerClient()).from("reviews").select(fields)
        .eq("product_id", productId).eq("user_id", viewerId).eq("is_hidden", true).maybeSingle();
      if (own.error) throw new Error("Own review unavailable");
      if (own.data) rows.push(own.data); // Only its author can see this private hidden row.
    }
    return jsonNoStore({
      viewerId, viewerName: auth.status === "authenticated" ? auth.profile?.displayName ?? null : null,
      reviews: [...rows.map(row => ({
        id: row.id, name: row.author_name, rating: row.rating, comment: row.comment, date: row.created_at,
        updatedAt: row.updated_at, source: "database", canEdit: row.user_id === viewerId, isHidden: row.is_hidden,
      })), ...publicDemoReviews(productId, product.data.name)],
    });
  } catch {
    return jsonNoStore({ error: "Could not load reviews. Try again." }, 503);
  }
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;
  const auth = await getAuthContext();
  if (auth.status === "error") return jsonNoStore({ error: "Review service is temporarily unavailable." }, 503);
  if (auth.status === "anonymous") return jsonNoStore({ error: "Sign in to write a review." }, 401);
  if (!auth.profile) return jsonNoStore({ error: "A customer profile is required." }, 403);
  const parsed = await readJsonObject(request, "Invalid review request.");
  if (!parsed.ok) return parsed.response;
  const { action, productId, ownerId, id, updatedAt, rating, comment } = parsed.body;
  if (ownerId !== auth.user.id) return jsonNoStore({ error: "Your account changed. Reload reviews." }, 409);
  if (!validId(productId) || !["create", "edit", "delete"].includes(String(action))) return jsonNoStore({ error: "Invalid review action." }, 400);
  if (action !== "delete" && (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== "string" || !comment.trim() || comment.trim().length > 1000)) {
    return jsonNoStore({ error: "Choose a rating from 1 to 5 and enter a comment of 1–1,000 characters." }, 400);
  }
  if (action !== "create" && (typeof id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) ||
      typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt)))) {
    return jsonNoStore({ error: "Reload the latest review before changing it." }, 400);
  }
  try {
    const client = await createSupabaseServerClient();
    if (action === "create") {
      // The existing trigger supplies user_id and author_name. Never accept either from the form.
      const result = await client.from("reviews").insert({ product_id: productId, rating, comment: (comment as string).trim() });
      if (result.error) return jsonNoStore({ error: result.error.code === "23505"
        ? "You already reviewed this product. Edit your existing review."
        : "Could not save your review. The product may no longer be active." }, result.error.code === "23505" ? 409 : 400);
    } else {
      const query = action === "edit"
        ? client.from("reviews").update({ rating, comment: (comment as string).trim(), updated_at: new Date().toISOString() })
        : client.from("reviews").delete();
      const result = await query.eq("id", id).eq("product_id", productId).eq("user_id", auth.user.id)
        .eq("updated_at", updatedAt).select("id").maybeSingle();
      if (result.error) throw new Error("Review update failed");
      if (!result.data) return jsonNoStore({ error: "Review changed or is no longer available. Reload before retrying." }, 409);
    }
    return jsonNoStore({ ok: true });
  } catch {
    return jsonNoStore({ error: "Review change was not confirmed. Reload before retrying." }, 503);
  }
}
