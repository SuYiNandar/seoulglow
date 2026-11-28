import type { NextRequest } from "next/server";
import { readJsonObject, rejectCrossOriginRequest } from "@/lib/auth/api-request";
import { getSiteUrl } from "@/lib/auth/redirects";
import {
  isStrongEnoughPassword,
  normalizeEmail,
  readPassword,
  readTrimmedString,
} from "@/lib/auth/validation";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const parsed = await readJsonObject(
    request,
    "Enter a display name, email, and password.",
  );
  if (!parsed.ok) return parsed.response;

  const input = parsed.body;
  const displayName = readTrimmedString(input.displayName, 80);
  const email = normalizeEmail(input.email);
  const password = readPassword(input.password);

  if (!displayName || !email || !password) {
    return jsonNoStore(
      {
        ok: false,
        error: "Enter a display name, a valid email, and a password.",
      },
      400,
    );
  }

  if (!isStrongEnoughPassword(password)) {
    return jsonNoStore(
      { ok: false, error: "Use at least 8 characters for your password." },
      400,
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const siteUrl = getSiteUrl(request);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${siteUrl}/auth/callback?next=/`,
      },
    });

    if (error) {
      console.error("Registration failed.", error);
      return jsonNoStore(
        {
          ok: false,
          error:
            "We could not create the account. Check your details and try again.",
        },
        400,
      );
    }

    const needsEmailConfirmation = !data.session;

    return jsonNoStore({
      ok: true,
      needsEmailConfirmation,
      message: needsEmailConfirmation
        ? "Check your inbox and confirm your email address, then sign in."
        : "Your account is ready.",
      redirectTo: needsEmailConfirmation ? null : "/",
    });
  } catch (error) {
    console.error("Registration failed.", error);
    return jsonNoStore(
      { ok: false, error: "Registration is temporarily unavailable." },
      500,
    );
  }
}
