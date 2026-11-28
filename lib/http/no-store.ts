import { NextResponse } from "next/server";

export const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
  Vary: "Cookie",
} as const;

export function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: NO_STORE_HEADERS,
  });
}

export function redirectNoStore(url: URL) {
  const response = NextResponse.redirect(url);

  Object.entries(NO_STORE_HEADERS).forEach(([name, value]) => {
    response.headers.set(name, value);
  });

  return response;
}
