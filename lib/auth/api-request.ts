import { jsonNoStore } from "@/lib/http/no-store";
import { isSameOriginRequest } from "@/lib/http/same-origin";

export function rejectCrossOriginRequest(request: Request) {
  if (isSameOriginRequest(request)) return null;

  return jsonNoStore({ ok: false, error: "Invalid request origin." }, 403);
}

export async function readJsonObject(request: Request, errorMessage: string) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return {
      ok: false as const,
      response: jsonNoStore({ ok: false, error: errorMessage }, 400),
    };
  }

  if (!body || typeof body !== "object") {
    return {
      ok: false as const,
      response: jsonNoStore({ ok: false, error: errorMessage }, 400),
    };
  }

  return {
    ok: true as const,
    body: body as Record<string, unknown>,
  };
}
