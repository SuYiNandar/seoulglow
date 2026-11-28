import { readActiveProducts } from "@/lib/catalog/server";
import { jsonNoStore } from "@/lib/http/no-store";

export async function GET() {
  try {
    return jsonNoStore({ ok: true, products: await readActiveProducts() });
  } catch {
    return jsonNoStore({ ok: false, error: "The live catalog is temporarily unavailable. Please try again." }, 503);
  }
}
