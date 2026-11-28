import { getAuthContext } from "@/lib/auth/dal";
import { jsonNoStore } from "@/lib/http/no-store";

export async function GET() {
  const auth = await getAuthContext();

  if (auth.status === "anonymous") {
    return jsonNoStore({ user: null });
  }

  if (auth.status === "error") {
    return jsonNoStore(
      { user: null, error: "Authentication is temporarily unavailable." },
      503,
    );
  }

  return jsonNoStore({
    user: {
      displayName: auth.profile?.displayName ?? null,
      role: auth.profile?.role ?? null,
    },
  });
}
