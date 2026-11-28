import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthContext, Viewer } from "./types";

export const getAuthContext = cache(async (): Promise<AuthContext> => {
  await connection();

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    const missingSession =
      !userError ||
      userError.name === "AuthSessionMissingError" ||
      userError.status === 400 ||
      userError.status === 401 ||
      userError.status === 403;

    if (userError && !missingSession) {
      console.error("Could not verify the Supabase session.", userError);
      return { status: "error" };
    }

    if (!user) {
      return { status: "anonymous" };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, display_name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Could not load the authenticated user's profile.", profileError);
    }

    const role =
      profile?.role === "admin"
        ? "admin"
        : profile?.role === "customer"
          ? "customer"
          : null;

    return {
      status: "authenticated",
      user: {
        id: user.id,
        email: user.email ?? null,
      },
      profile:
        profile && role
          ? {
              id: profile.id,
              email: profile.email,
              displayName: profile.display_name,
              role,
            }
          : null,
    };
  } catch (error) {
    console.error("Authentication is unavailable.", error);
    return { status: "error" };
  }
});

export async function getCurrentViewer(): Promise<Viewer | null> {
  const auth = await getAuthContext();

  if (auth.status !== "authenticated" || !auth.profile) {
    return null;
  }

  return {
    ...auth.user,
    displayName: auth.profile.displayName,
    role: auth.profile.role,
  };
}
