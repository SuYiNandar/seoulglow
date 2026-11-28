import { requireAdminApi } from "@/lib/auth/dal";
import {
  IMAGE_BUCKET,
  storagePathPattern,
} from "@/lib/product-images";
import { publicImageClient } from "@/lib/product-images/public";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NO_STORE_HEADERS } from "@/lib/http/no-store";

const IMAGE_HEADERS = {
  ...NO_STORE_HEADERS,
  "Content-Type": "image/webp",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  const path = segments.join("/");

  if (!hasSupabaseEnv() || !storagePathPattern.test(path)) {
    return new Response(null, { status: 404, headers: IMAGE_HEADERS });
  }

  try {
    const publicResult = await publicImageClient()
      .storage.from(IMAGE_BUCKET)
      .download(path);

    let data = publicResult.data;
    let error = publicResult.error;

    if (error || !data) {
      const auth = await requireAdminApi();
      if (!auth.ok) return new Response(null, { status: 404, headers: IMAGE_HEADERS });

      const privateResult = await (
        await createSupabaseServerClient()
      ).storage
        .from(IMAGE_BUCKET)
        .download(path);

      data = privateResult.data;
      error = privateResult.error;
    }

    if (error || !data) return new Response(null, { status: 404, headers: IMAGE_HEADERS });

    return new Response(data, { headers: IMAGE_HEADERS });
  } catch {
    return new Response(null, { status: 503, headers: IMAGE_HEADERS });
  }
}
