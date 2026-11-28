import type { NextRequest } from "next/server";
import { getSiteUrl, safeRedirectPath } from "@/lib/auth/redirects";
import { redirectNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedOtpTypes = [
  "signup",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
  "email",
] as const;

type AllowedOtpType = (typeof allowedOtpTypes)[number];

function isAllowedOtpType(value: string | null): value is AllowedOtpType {
  return allowedOtpTypes.some((type) => type === value);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const requestedNext = searchParams.get("next");
  const fallbackNext = type === "recovery" ? "/reset-password" : "/";
  const next = safeRedirectPath(requestedNext, fallbackNext);
  const siteUrl = getSiteUrl(request);

  if (!tokenHash || !isAllowedOtpType(type)) {
    return redirectNoStore(
      new URL("/login?error=confirmation-link-invalid", siteUrl),
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error) {
      console.error("Email confirmation failed.", error);
      return redirectNoStore(
        new URL("/login?error=confirmation-link-invalid", siteUrl),
      );
    }

    return redirectNoStore(new URL(next, siteUrl));
  } catch (error) {
    console.error("Email confirmation failed.", error);
    return redirectNoStore(
      new URL("/login?error=confirmation-failed", siteUrl),
    );
  }
}
