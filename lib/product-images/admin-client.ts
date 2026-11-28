import type { AdminProductFormInput } from '@/lib/admin-demo';
import { MAX_PRODUCT_UPLOAD_BYTES, PRODUCT_UPLOAD_SIZE_ERROR, type ManagedProduct, type SelectedProductImage } from '@/lib/product-images';

export async function loadManagedProducts() {
  const response = await fetch('/api/admin/products', { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) return { ok: false as const, configured: data.configured !== false, error: data.error as string };
  return { ok: true as const, products: data.products as ManagedProduct[] };
}
export async function saveManagedProduct(product: ManagedProduct | 'new', fields: AdminProductFormInput, images: SelectedProductImage[], createKey: string) {
  const tooLarge = () => ({ ok: false as const, message: PRODUCT_UPLOAD_SIZE_ERROR, errors: undefined, conflict: false });
  if (images.reduce((bytes, image) => bytes + (image.file?.size ?? 0), 0) > MAX_PRODUCT_UPLOAD_BYTES) return tooLarge();
  const body = new FormData();
  const selection = images.map((image,index) => {
    if (image.file) { const file = `file-${index}`; body.append(file,image.file); return { file }; }
    return { id: image.saved!.id };
  });
  body.append('payload', JSON.stringify({ id: product === 'new' ? null : product.id, version: product === 'new' ? 0 : product.imageVersion, createKey, fields, images: selection }));
  // Measure and send the same encoded body, including its multipart boundary,
  // filenames and JSON. File sizes alone cannot establish the request size.
  const encoded = new Response(body);
  const upload = await encoded.blob();
  if (upload.size > MAX_PRODUCT_UPLOAD_BYTES) return tooLarge();
  const response = await fetch('/api/admin/products', { method: 'POST', body: upload,
    headers: { 'Content-Type': encoded.headers.get('Content-Type')! } });
  // Hosting may reject the request before our route runs, with a non-JSON 413.
  if (response.status === 413) return tooLarge();
  const data = await response.json().catch(() => null);
  if (!response.ok) return { ok: false as const, message: String(data?.error ?? 'Save was not confirmed. Reload products before retrying.'), errors: data?.errors, conflict: response.status === 409 };
  if (!data?.product) throw new Error('Save response did not confirm a product.');
  window.dispatchEvent(new Event('product-images-saved'));
  return { ok: true as const, product: data.product as ManagedProduct, message: String(data.message) };
}

export async function retireManagedProduct(product: ManagedProduct) {
  const response = await fetch('/api/admin/products', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: product.id, version: product.imageVersion }) });
  const data = await response.json();
  if (!response.ok) return { ok: false as const, message: String(data.error ?? 'Retirement failed.') };
  window.dispatchEvent(new Event('product-images-saved'));
  return { ok: true as const, product: data.product as ManagedProduct, message: 'Product retired in Supabase. Its records and images are preserved.' };
}
