import type { NextRequest } from "next/server";
import { readJsonObject, rejectCrossOriginRequest } from "@/lib/auth/api-request";
import { getSiteUrl } from "@/lib/auth/redirects";
import { normalizeEmail } from "@/lib/auth/validation";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const parsed = await readJsonObject(
    request,
    "Enter a valid email address.",
  );
  if (!parsed.ok) return parsed.response;

  const email = normalizeEmail(parsed.body.email);

  if (!email) {
    return jsonNoStore(
      { ok: false, error: "Enter a valid email address." },
      400,
    );
  }

  const genericMessage =
    "If an account exists for that email, a password-reset link is on its way.";

  try {
    const supabase = await createSupabaseServerClient();
    const siteUrl = getSiteUrl(request);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    });

    if (error?.status === 429) {
      return jsonNoStore(
        {
          ok: false,
          error: "Too many requests. Wait a moment and try again.",
        },
        429,
      );
    }

    if (error) {
      console.error("Password-reset email failed.", error);
    }

    return jsonNoStore({ ok: true, message: genericMessage });
  } catch (error) {
    console.error("Password-reset request failed.", error);
    return jsonNoStore(
      { ok: false, error: "Password reset is temporarily unavailable." },
      500,
    );
  }
}
