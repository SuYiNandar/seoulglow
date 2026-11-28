import type { NextConfig } from "next";

const noStoreHeaders = [
  {
    key: "Cache-Control",
    value: "private, no-store, no-cache, max-age=0, must-revalidate",
  },
  { key: "Pragma", value: "no-cache" },
  { key: "Expires", value: "0" },
  { key: "Vary", value: "Cookie" },
];

const protectedRoutes = [
  "/admin/:path*",
  "/api/admin/:path*",
  "/api/auth/:path*",
  "/auth/:path*",
  "/login/:path*",
  "/register/:path*",
  "/forgot-password/:path*",
  "/reset-password/:path*",
  "/unauthorized/:path*",
];

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    proxyClientMaxBodySize: 26 * 1024 * 1024,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Only static assets may enter the optimizer's shared cache. Storage proxy
    // images must be fetched directly so their authorization is rechecked.
    localPatterns: [
      { pathname: '/products/**', search: '' },
      { pathname: '/images/**', search: '' },
    ],
  },
  async headers() {
    return protectedRoutes.map((source) => ({
      source,
      headers: noStoreHeaders,
    }));
  },
  turbopack: {},

};

export default nextConfig;
