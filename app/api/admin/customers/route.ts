import { getDemoCustomerProfiles } from "@/lib/admin-customers/demo-profiles";
import { requireAdminApi } from "@/lib/auth/dal";
import { jsonNoStore } from "@/lib/http/no-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Read-only customer directory: no Auth admin/service-role API and no account mutations.
export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.from("profiles")
      .select("id,display_name,email,created_at")
      .eq("role", "customer")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .abortSignal(AbortSignal.timeout(10000));
    if (error || !data) throw new Error("Customer query failed");
    return jsonNoStore({
      ok: true,
      customers: [...data.map(profile => ({
        id: profile.id,
        name: profile.display_name,
        email: profile.email,
        joinedAt: profile.created_at,
        source: "database" as const,
      })), ...getDemoCustomerProfiles()],
    });
  } catch {
    return jsonNoStore({ ok: false, error: "Could not load customer profiles. Try again." }, 503);
  }
}
