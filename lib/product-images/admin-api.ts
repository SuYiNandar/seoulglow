import { requireAdminApi } from "@/lib/auth/dal";
import { validateAdminProductForm } from "@/lib/admin-demo";
import { jsonNoStore } from "@/lib/http/no-store";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET, PRODUCT_UPLOAD_SIZE_ERROR } from "@/lib/product-images";
import {
  managedProduct,
  productSelect,
  removeUnreferenced,
} from "@/lib/product-images/management";
import {
  parseUploadPayload,
  prepareImageEntries,
  readProductForm,
  ProductUploadTooLargeError,
  type ProductImageEntry,
} from "@/lib/product-images/admin-request";

function unavailable() {
  return jsonNoStore(
    {
      ok: false,
      configured: hasSupabaseEnv(),
      error:
        "Product persistence is unavailable. Check Supabase and review migration 20261119000100_product_image_management.sql. Required image-management columns or policies may be missing.",
    },
    503,
  );
}

export async function getAdminProductsResponse() {
  if (!hasSupabaseEnv()) return unavailable();

  const auth = await requireAdminApi();
  if (!auth.ok) {
    return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  }

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("products")
      .select(productSelect)
      .order("id");

    if (error || !data) return unavailable();

    return jsonNoStore({
      ok: true,
      configured: true,
      products: data.map(managedProduct),
    });
  } catch {
    return unavailable();
  }
}

export async function saveAdminProductResponse(request: Request) {
  if (!hasSupabaseEnv()) return unavailable();

  const auth = await requireAdminApi();
  if (!auth.ok) {
    return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  }

  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonNoStore({ ok: false, error: "Invalid request origin." }, 403);
  }

  let form: FormData;
  try {
    form = await readProductForm(request);
  } catch (error) {
    const tooLarge = error instanceof ProductUploadTooLargeError;
    return jsonNoStore(
      {
        ok: false,
        error: tooLarge ? PRODUCT_UPLOAD_SIZE_ERROR : "Invalid upload. Choose valid product data and image files.",
      },
      tooLarge ? 413 : 400,
    );
  }

  const payload = parseUploadPayload(form);
  if (!payload.ok) {
    return jsonNoStore({ ok: false, error: payload.error }, 400);
  }

  const validation = validateAdminProductForm(payload.fields);
  if (!validation.ok) {
    return jsonNoStore(
      { ok: false, error: "Fix the highlighted fields.", errors: validation.errors },
      400,
    );
  }

  let entries: ProductImageEntry[];
  try {
    entries = await prepareImageEntries(form, payload.images);
  } catch {
    return jsonNoStore(
      {
        ok: false,
        error:
          "Choose up to 5 valid, non-animated JPG, PNG or WebP images, each at most 4 MiB and 25 megapixels. The complete save must fit within 4 MiB.",
      },
      400,
    );
  }

  const client = await createSupabaseServerClient();
  const uploaded: string[] = [];
  let saving = false;

  try {
    if (payload.id === null) {
      const prior = await client
        .from("products")
        .select(productSelect)
        .eq("image_create_key", payload.createKey)
        .maybeSingle();

      if (prior.error) return unavailable();

      if (prior.data) {
        return jsonNoStore({
          ok: true,
          product: managedProduct(prior.data),
          message: "The earlier save completed. Product loaded.",
        });
      }
    }

    let oldPaths: string[] = [];

    if (payload.id !== null) {
      const current = await client
        .from("products")
        .select(productSelect)
        .eq("id", payload.id)
        .maybeSingle();

      if (current.error) return unavailable();
      if (!current.data) {
        return jsonNoStore({ ok: false, error: "Product not found." }, 404);
      }
      if (
        current.data.image_version !== payload.version ||
        current.data.status === "retired"
      ) {
        return jsonNoStore(
          {
            ok: false,
            error: "Product changed. Close and reopen the editor before saving.",
          },
          409,
        );
      }

      const currentImages = current.data.product_images as {
        id: number;
        storage_path: string | null;
      }[];
      const retained = entries
        .filter((entry) => "id" in entry)
        .map((entry) => ("id" in entry ? entry.id : ""));

      if (
        retained.some(
          (id) => !currentImages.some((image) => String(image.id) === id),
        )
      ) {
        return jsonNoStore(
          { ok: false, error: "Image does not belong to this product." },
          400,
        );
      }

      oldPaths = currentImages
        .filter(
          (image) =>
            !retained.includes(String(image.id)) && image.storage_path,
        )
        .map((image) => image.storage_path!);
    } else if (entries.some((entry) => "id" in entry)) {
      return jsonNoStore(
        {
          ok: false,
          error: "A new product cannot reuse another product’s image records.",
        },
        400,
      );
    }

    const images: ({ id: string } | { path: string })[] = [];

    for (const entry of entries) {
      if ("id" in entry) {
        images.push(entry);
        continue;
      }

      const path = `${auth.viewer.id}/${crypto.randomUUID()}.webp`;
      const { error } = await client.storage
        .from(IMAGE_BUCKET)
        .upload(path, entry.bytes, {
          contentType: "image/webp",
          upsert: false,
        });

      if (error) {
        await removeUnreferenced(client, uploaded);
        return jsonNoStore(
          {
            ok: false,
            error:
              "Upload failed. Previous product images were not changed. Check the Storage bucket and policies.",
          },
          503,
        );
      }

      uploaded.push(path);
      images.push({ path });
    }

    saving = true;
    const result = await client.rpc("save_product_with_images", {
      p_id: payload.id,
      p_expected_version: payload.version,
      p_create_key: payload.createKey,
      p_fields: validation.value,
      p_images: images,
    });

    if (result.error) {
      if (/^[0-9A-Z]{5}$/.test(result.error.code ?? "")) {
        await removeUnreferenced(client, uploaded);
      }
      return jsonNoStore(
        {
          ok: false,
          error:
            result.error.code === "40001"
              ? "Product changed. Close and reopen the editor before saving."
              : "Save was not confirmed. Reload products before retrying; your previous images are preserved on a failed transaction.",
        },
        result.error.code === "40001" ? 409 : 503,
      );
    }

    const saved = await client
      .from("products")
      .select(productSelect)
      .eq("id", result.data)
      .single();

    if (saved.error) {
      return jsonNoStore(
        {
          ok: false,
          error: "Save may have completed. Reload products to confirm before retrying.",
        },
        503,
      );
    }

    const savedImages = saved.data.product_images as {
      storage_path: string | null;
    }[];
    const actualPaths = savedImages.map((image) => image.storage_path);
    const cleaned = await removeUnreferenced(client, [
      ...oldPaths,
      ...uploaded.filter((path) => !actualPaths.includes(path)),
    ]);

    return jsonNoStore({
      ok: true,
      product: managedProduct(saved.data),
      message: cleaned
        ? "Product and images saved to Supabase."
        : "Product saved. Some unused uploads remain in Storage for administrator cleanup.",
    });
  } catch {
    if (!saving) await removeUnreferenced(client, uploaded);
    return jsonNoStore(
      {
        ok: false,
        error: "Save was not confirmed. Reload products before retrying.",
      },
      503,
    );
  }
}

export async function retireAdminProductResponse(request: Request) {
  if (!hasSupabaseEnv()) return unavailable();

  const auth = await requireAdminApi();
  if (!auth.ok) {
    return jsonNoStore({ ok: false, error: auth.error }, auth.status);
  }

  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return jsonNoStore({ ok: false, error: "Invalid request origin." }, 403);
  }

  try {
    const { id, version } = (await request.json()) as {
      id?: unknown;
      version?: unknown;
    };

    if (
      !Number.isSafeInteger(id) ||
      Number(id) <= 0 ||
      !Number.isSafeInteger(version) ||
      Number(version) < 0
    ) {
      return jsonNoStore(
        { ok: false, error: "Invalid product." },
        400,
      );
    }

    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("products")
      .update({
        status: "retired",
        image_version: Number(version) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("image_version", version)
      .neq("status", "retired")
      .select(productSelect)
      .maybeSingle();

    if (error) return unavailable();
    if (!data) {
      return jsonNoStore(
        { ok: false, error: "Product changed. Reload before retiring." },
        409,
      );
    }

    return jsonNoStore({ ok: true, product: managedProduct(data) });
  } catch {
    return unavailable();
  }
}
