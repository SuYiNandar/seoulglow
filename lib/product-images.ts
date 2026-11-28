import type { AdminProduct } from '@/data/admin-demo';

export const MAX_PRODUCT_IMAGES = 5;
// Leave headroom below the hosting provider's default 4.5 MB payload limit.
// The request limit includes multipart metadata, not just image bytes.
export const MAX_PRODUCT_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const PRODUCT_UPLOAD_SIZE_ERROR = 'The complete upload must be at most 4 MiB, including form data. Choose smaller images or upload fewer images in each save.';
export const IMAGE_BUCKET = 'product-images';
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
export type SavedProductImage = { id: string; url: string; storagePath: string | null };
export type SelectedProductImage = { key: string; url: string; saved?: SavedProductImage; file?: File };
export type ManagedProduct = AdminProduct & { images: SavedProductImage[]; imageVersion: number };

export function validateImageFile(file: Pick<File, 'name' | 'type' | 'size'>): string | null {
  const extensions: Record<string, RegExp> = {
    'image/jpeg': /\.jpe?g$/i, 'image/png': /\.png$/i, 'image/webp': /\.webp$/i,
  };
  if (!extensions[file.type]?.test(file.name)) return 'Choose JPG, PNG or WebP images with a matching file extension.';
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) return 'Each image must be non-empty and no larger than 4 MiB; the complete save must also fit within 4 MiB.';
  return null;
}

// The first entry is always primary. These operations never mutate the input.
export function makePrimary<T>(images: T[], index: number): T[] {
  if (index < 0 || index >= images.length) return images;
  return [images[index], ...images.filter((_, i) => i !== index)];
}
export function removeImage<T>(images: T[], index: number): T[] {
  return images.filter((_, i) => i !== index);
}
export function selectionError(existingCount: number, files: File[], replacing = false): string | null {
  if (!files.length) return 'Choose at least one image.';
  if ((replacing && files.length !== 1) || existingCount + files.length - (replacing ? 1 : 0) > MAX_PRODUCT_IMAGES) return 'A product can have up to 5 images.';
  return files.map(validateImageFile).find(Boolean) ?? null;
}
export const storagePathPattern = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;
export function imageFileUrl(path: string) { return `/api/product-images/file/${path}`; }
