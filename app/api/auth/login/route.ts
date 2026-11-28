import type { NextRequest } from "next/server";
import { readJsonObject, rejectCrossOriginRequest } from "@/lib/auth/api-request";
import { resolveLoginRedirect } from "@/lib/auth/redirects";
import { normalizeEmail, readPassword } from "@/lib/auth/validation";
import { getLoginFailure } from "@/lib/auth/login-errors";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const parsed = await readJsonObject(
    request,
    "Enter a valid email address and password.",
  );
  if (!parsed.ok) return parsed.response;

  const input = parsed.body;
  const email = normalizeEmail(input.email);
  const password = readPassword(input.password);

  if (!email || !password) {
    return jsonNoStore(
      { ok: false, error: "Enter a valid email address and password." },
      400,
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      const failure = getLoginFailure(error);
      console.error("[auth/login] Supabase sign-in failed.", JSON.stringify(failure.diagnostic));
      return jsonNoStore(
        { ok: false, error: failure.message },
        failure.status,
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Could not load the profile after login.");
    }

    const role = profile?.role === "admin" ? "admin" : "customer";
    const requestedNext =
      typeof input.next === "string" ? input.next : undefined;
    const redirectTo = resolveLoginRedirect(requestedNext, role);

    return jsonNoStore({ ok: true, role, redirectTo });
  } catch (error) {
    const failure = getLoginFailure(error);
    console.error("[auth/login] Sign-in unavailable.", JSON.stringify(failure.diagnostic));
    return jsonNoStore(
      { ok: false, error: "Sign-in is temporarily unavailable." },
      503,
    );
  }
}
