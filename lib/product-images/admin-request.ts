import type { AdminProductFormInput } from "@/lib/admin-demo";
import { MAX_PRODUCT_IMAGES, MAX_PRODUCT_UPLOAD_BYTES } from "@/lib/product-images";
import { prepareProductImage } from "@/lib/product-images/server";

export class ProductUploadTooLargeError extends Error {}
const PRODUCT_FIELDS = [
  "name",
  "cardName",
  "brand",
  "category",
  "description",
  "price",
  "status",
] as const;

export type ProductImageEntry =
  | { id: string }
  | { file: File; bytes: Buffer };

export async function readProductForm(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_PRODUCT_UPLOAD_BYTES) {
    throw new ProductUploadTooLargeError("too-large");
  }

  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalid-body");

  const parts: Uint8Array[] = [];
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    size += value.length;
    if (size > MAX_PRODUCT_UPLOAD_BYTES) {
      await reader.cancel();
      throw new ProductUploadTooLargeError("too-large");
    }

    parts.push(value);
  }

  return new Response(Buffer.concat(parts), {
    headers: {
      "Content-Type": request.headers.get("content-type") ?? "",
    },
  }).formData();
}

export function parseUploadPayload(form: FormData) {
  let parsed: unknown;

  try {
    parsed = JSON.parse(String(form.get("payload"))) as unknown;
  } catch {
    return { ok: false as const, error: "Invalid product data." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false as const,
      error: "Invalid product or image selection.",
    };
  }

  const payload = parsed as Record<string, unknown>;
  const fields = payload.fields;
  const images = payload.images;
  const id = payload.id;
  const version = payload.version;
  const createKey = payload.createKey;

  if (
    !fields ||
    typeof fields !== "object" ||
    Array.isArray(fields) ||
    PRODUCT_FIELDS.some(
      (key) => typeof (fields as Record<string, unknown>)[key] !== "string",
    ) ||
    !Array.isArray(images) ||
    images.length > MAX_PRODUCT_IMAGES ||
    !(id === null || (Number.isSafeInteger(id) && Number(id) > 0)) ||
    !Number.isSafeInteger(version) ||
    Number(version) < 0 ||
    typeof createKey !== "string" ||
    !/^[0-9a-f-]{36}$/.test(createKey)
  ) {
    return {
      ok: false as const,
      error: "Invalid product or image selection.",
    };
  }

  return {
    ok: true as const,
    fields: fields as AdminProductFormInput,
    images,
    id: id as number | null,
    version: Number(version),
    createKey,
  };
}

export async function prepareImageEntries(form: FormData, images: unknown[]) {
  const entries: ProductImageEntry[] = [];
  const used = new Set<string>();

  for (const item of images) {
    if (!item || typeof item !== "object") throw new Error("invalid-image");
    const candidate = item as Record<string, unknown>;

    if (
      typeof candidate.id === "string" &&
      /^\d+$/.test(candidate.id) &&
      !("file" in candidate)
    ) {
      if (used.has(`id:${candidate.id}`)) throw new Error("duplicate-image");
      used.add(`id:${candidate.id}`);
      entries.push({ id: candidate.id });
      continue;
    }

    if (
      typeof candidate.file === "string" &&
      /^file-[0-4]$/.test(candidate.file) &&
      !("id" in candidate)
    ) {
      if (used.has(candidate.file)) throw new Error("duplicate-image");
      used.add(candidate.file);

      const file = form.get(candidate.file);
      if (!(file instanceof File)) throw new Error("missing-image");

      entries.push({ file, bytes: await prepareProductImage(file) });
      continue;
    }

    throw new Error("invalid-image");
  }

  return entries;
}
