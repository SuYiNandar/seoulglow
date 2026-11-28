import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";

export type PublicImageMap = Record<string, string[]>;

export function publicImageClient() {
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv();

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

export async function readPublicImageMap(): Promise<PublicImageMap | null> {
  const { data, error } = await publicImageClient()
    .from("products")
    .select("id,product_images(url,sort_order)")
    .eq("status", "active");

  if (error) return null;

  return Object.fromEntries(
    (data ?? []).map((product) => [
      product.id,
      [...product.product_images]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((image) => image.url),
    ]),
  );
}
