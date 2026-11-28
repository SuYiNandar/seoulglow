import { requireAdminApi } from "@/lib/auth/dal";
import { jsonNoStore } from "@/lib/http/no-store";

export async function GET() {
  const auth = await requireAdminApi();

  if (!auth.ok) {
    return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  }

  return jsonNoStore({
    ok: true,
    admin: {
      displayName: auth.viewer.displayName,
      role: auth.viewer.role,
    },
  });
}
