import type { NextRequest } from "next/server";

export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/",
) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  if (value.includes("\\") || value.includes("\r") || value.includes("\n")) {
    return fallback;
  }

  try {
    const url = new URL(value, "http://seoulglow.local");

    if (url.origin !== "http://seoulglow.local") {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function isAdminPath(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

export function resolveLoginRedirect(
  requestedNext: string | undefined,
  role: "admin" | "customer",
) {
  const redirectTo = safeRedirectPath(
    requestedNext,
    role === "admin" ? "/admin" : "/",
  );

  if (role !== "admin" && isAdminPath(redirectTo)) {
    return "/unauthorized";
  }

  return redirectTo;
}

export function getSiteUrl(request: NextRequest) {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configuredSiteUrl) {
    try {
      const url = new URL(configuredSiteUrl);

      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.origin;
      }
    } catch {
      // Fall through to the request origin.
    }
  }

  return request.nextUrl.origin;
}
