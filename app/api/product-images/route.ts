import { jsonNoStore } from "@/lib/http/no-store";
import { readPublicImageMap } from "@/lib/product-images/public";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export async function GET() {
  if (!hasSupabaseEnv()) {
    return jsonNoStore({ available: false, images: {} });
  }

  try {
    const images = await readPublicImageMap();

    if (!images) {
      return jsonNoStore({ available: false, images: {} }, 503);
    }

    return jsonNoStore({ available: true, images });
  } catch {
    return jsonNoStore({ available: false, images: {} }, 503);
  }
}
