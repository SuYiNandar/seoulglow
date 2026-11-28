'use client';
import { useEffect, useState } from 'react';

type ImageMap = Record<string, string[]>;
let pending: Promise<ImageMap | null> | null = null;
function loadImages() {
  if (!pending) pending = fetch('/api/product-images', { cache: 'no-store' })
    .then(async response => {
      const data = await response.json();
      return response.ok && data.available ? data.images as ImageMap : null;
    }).catch(() => null).finally(() => { pending = null; });
  return pending;
}
export function useProductImages(productId?: number): string[] | undefined {
  const [images, setImages] = useState<ImageMap | null>(null);
  useEffect(() => {
    if (productId === undefined) return;
    let active = true;
    const reload = () => { void loadImages().then(value => { if (active) setImages(value); }); };
    reload();
    window.addEventListener('focus', reload);
    window.addEventListener('product-images-saved', reload);
    return () => { active = false; window.removeEventListener('focus', reload); window.removeEventListener('product-images-saved', reload); };
  }, [productId]);
  return productId === undefined ? undefined : images?.[productId];
}
