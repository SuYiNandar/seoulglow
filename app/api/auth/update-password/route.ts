import type { NextRequest } from "next/server";
import { readJsonObject, rejectCrossOriginRequest } from "@/lib/auth/api-request";
import {
  isStrongEnoughPassword,
  readPassword,
} from "@/lib/auth/validation";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const parsed = await readJsonObject(request, "Enter a new password.");
  if (!parsed.ok) return parsed.response;

  const password = readPassword(parsed.body.password);

  if (!password || !isStrongEnoughPassword(password)) {
    return jsonNoStore(
      { ok: false, error: "Use at least 8 characters for your new password." },
      400,
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "This password-reset link is invalid or expired. Request a new one.",
        },
        401,
      );
    }

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "The password could not be updated. Request a new reset link and try again.",
        },
        400,
      );
    }

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      console.error("Sign-out after password update failed.", signOutError);
    }

    return jsonNoStore({
      ok: true,
      redirectTo: "/login?message=password-updated",
    });
  } catch (error) {
    console.error("Password update failed.", error);
    return jsonNoStore(
      { ok: false, error: "Password update is temporarily unavailable." },
      500,
    );
  }
}
