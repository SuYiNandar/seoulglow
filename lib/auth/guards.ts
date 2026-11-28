import "server-only";

import { redirect } from "next/navigation";
import { getAuthContext } from "./context";
import type { Viewer } from "./types";

export async function requireAdminPage(nextPath = "/admin") {
  const auth = await getAuthContext();

  if (auth.status === "anonymous") {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (auth.status === "error") {
    redirect("/login?error=authentication-unavailable");
  }

  if (auth.profile?.role !== "admin") {
    redirect("/unauthorized");
  }

  return auth.profile;
}

export async function requireAdminApi() {
  const auth = await getAuthContext();

  if (auth.status === "anonymous") {
    return {
      ok: false as const,
      status: 401,
      error: "Authentication required.",
    };
  }

  if (auth.status === "error") {
    return {
      ok: false as const,
      status: 503,
      error: "Authentication is temporarily unavailable.",
    };
  }

  if (auth.profile?.role !== "admin") {
    return {
      ok: false as const,
      status: 403,
      error: "Administrator access required.",
    };
  }

  return {
    ok: true as const,
    viewer: {
      ...auth.user,
      displayName: auth.profile.displayName,
      role: auth.profile.role,
    } satisfies Viewer,
  };
}
