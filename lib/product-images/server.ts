import 'server-only';
import sharp from 'sharp';
import { MAX_IMAGE_BYTES, validateImageFile } from '@/lib/product-images';

export async function prepareProductImage(file: File): Promise<Buffer> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = sharp(bytes, { limitInputPixels: 25_000_000, failOn: 'warning', animated: false });
  const metadata = await image.metadata();
  const format = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
  if (metadata.format !== format || (metadata.pages ?? 1) > 1) throw new Error('Use a valid, non-animated JPG, PNG or WebP image.');
  // Decode and re-encode: reject corrupt/spoofed images and strip EXIF metadata.
  const result = await image.rotate().webp({ quality: 90 }).toBuffer();
  if (result.length > MAX_IMAGE_BYTES) throw new Error('Processed image exceeds 4 MiB. Choose a smaller image.');
  return result;
}
