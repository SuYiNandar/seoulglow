import { cookies } from "next/headers";
import { rejectCrossOriginRequest } from "@/lib/auth/api-request";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Supabase sign-out failed. Clearing auth cookies.", error);
      const cookieStore = await cookies();

      cookieStore.getAll().forEach((cookie) => {
        if (cookie.name.startsWith("sb-")) {
          cookieStore.delete(cookie.name);
        }
      });
    }

    return jsonNoStore({ ok: true });
  } catch (error) {
    console.error("Sign-out failed.", error);
    return jsonNoStore(
      { ok: false, error: "Sign-out is temporarily unavailable." },
      500,
    );
  }
}
