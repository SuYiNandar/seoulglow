import type { NextRequest } from "next/server";
import { getSiteUrl, safeRedirectPath } from "@/lib/auth/redirects";
import { redirectNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"), "/");
  const errorCode = searchParams.get("error");
  const siteUrl = getSiteUrl(request);

  if (errorCode) {
    return redirectNoStore(
      new URL("/login?error=confirmation-failed", siteUrl),
    );
  }

  if (!code) {
    return redirectNoStore(
      new URL("/login?error=missing-confirmation-code", siteUrl),
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Auth code exchange failed.", error);
      return redirectNoStore(
        new URL("/login?error=confirmation-link-invalid", siteUrl),
      );
    }

    return redirectNoStore(new URL(next, siteUrl));
  } catch (error) {
    console.error("Auth callback failed.", error);
    return redirectNoStore(
      new URL("/login?error=confirmation-failed", siteUrl),
    );
  }
}
