import { getAuthContext } from "@/lib/auth/dal";
import { rejectCrossOriginRequest, readJsonObject } from "@/lib/auth/api-request";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthContext();
  if (auth.status === "error") return jsonNoStore({ error: "Cannot verify your account. Try again." }, 503);
  if (auth.status === "anonymous") return jsonNoStore({ userId: null, wishlist: [] });
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.from("wishlist_items").select("product_id")
      .eq("user_id", auth.user.id).order("created_at");
    if (error || !data) throw new Error("Wishlist read failed");
    return jsonNoStore({ userId: auth.user.id, wishlist: data.map(row => row.product_id) });
  } catch {
    return jsonNoStore({ error: "Could not load your wishlist. Try again." }, 503);
  }
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;
  const auth = await getAuthContext();
  if (auth.status === "error") return jsonNoStore({ error: "Cannot verify your account. Try again." }, 503);
  if (auth.status === "anonymous") return jsonNoStore({ error: "Sign in to save your wishlist." }, 401);
  const parsed = await readJsonObject(request, "Invalid wishlist request.");
  if (!parsed.ok) return parsed.response;
  const { productId, action, ownerId } = parsed.body;
  // Reject an action started under an earlier account. Never trust a supplied owner for writes.
  if (ownerId !== auth.user.id) return jsonNoStore({ error: "Your account changed. Try again." }, 409);
  if (typeof productId !== "number" || !Number.isSafeInteger(productId) || Number(productId) <= 0 || (action !== "add" && action !== "remove")) {
    return jsonNoStore({ error: "Choose a valid product and wishlist action." }, 400);
  }
  try {
    const client = await createSupabaseServerClient();
    const result = action === "add"
      ? await client.from("wishlist_items").insert({ user_id: auth.user.id, product_id: productId })
      : await client.from("wishlist_items").delete().eq("user_id", auth.user.id).eq("product_id", productId);
    // A repeated add is already successful; RLS still protects all other inserts.
    if (result.error && !(action === "add" && result.error.code === "23505")) {
      return jsonNoStore({ error: "Could not update your wishlist. The product may no longer be available." }, 400);
    }
    const { data, error } = await client.from("wishlist_items").select("product_id")
      .eq("user_id", auth.user.id).order("created_at");
    if (error || !data) throw new Error("Wishlist refresh failed");
    return jsonNoStore({ userId: auth.user.id, wishlist: data.map(row => row.product_id) });
  } catch {
    return jsonNoStore({ error: "Wishlist update was not confirmed. Reload before retrying." }, 503);
  }
}
