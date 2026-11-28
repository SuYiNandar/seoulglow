"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { PRODUCT_IMAGE_PLACEHOLDER, type Product } from "@/data/products";
import { getGalleryImages, getNextGalleryIndex } from "@/lib/product-gallery";

export { getGalleryImages };

type Props = Pick<Product, "name" | "image" | "images"> & { productId?: number };

export default function ProductGallery({ name, image, images }: Props) {
  const gallery = getGalleryImages(image, images);
  const [selected, setSelected] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedImage = gallery.includes(selected) ? selected : gallery[0];
  const selectedIndex = gallery.indexOf(selectedImage);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = getNextGalleryIndex(event.key, index, gallery.length);
    if (next === null) return;
    event.preventDefault();
    setSelected(gallery[next]);
    thumbnails.current[next]?.focus();
  }

  return (
    <figure aria-label={`${name} product gallery`} className="min-w-0">
      <div className="relative flex aspect-square max-h-[400px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#EADBD5] bg-[#FFFDFA] sm:aspect-auto sm:h-[380px] lg:h-[400px]">
        {selectedImage && !failedImages.includes(selectedImage) ? (
          <Image
            key={selectedImage}
            src={selectedImage}
            unoptimized={selectedImage.startsWith('/api/product-images/file/')}
            alt={selectedImage === PRODUCT_IMAGE_PLACEHOLDER ? `Product photo unavailable for ${name}` : `${name} — product image ${selectedIndex + 1} of ${gallery.length}`}
            fill
            preload={selectedIndex === 0}
            sizes="(max-width: 639px) calc(100vw - 66px), (max-width: 1023px) calc(100vw - 106px), (max-width: 1279px) 38vw, 483px"
            className="object-contain p-3 sm:p-4"
            onError={() => setFailedImages((current) => current.includes(selectedImage) ? current : [...current, selectedImage])}
          />
        ) : (
          <p role="status" className="px-6 text-center text-sm text-gray-600">
            Image unavailable for {name}.
          </p>
        )}
      </div>

      {gallery.length > 1 && (
        <div role="group" aria-label={`Choose an image of ${name}`} className="mt-3 flex max-w-full gap-2 overflow-x-auto rounded-xl bg-[#FFFCF8]/70 p-2">
          {gallery.map((src, index) => (
            <button
              key={src}
              ref={(button) => { thumbnails.current[index] = button; }}
              type="button"
              aria-label={`Show image ${index + 1} of ${gallery.length} of ${name}`}
              aria-pressed={src === selectedImage}
              onClick={() => setSelected(src)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A94D6B] sm:h-18 sm:w-18 ${
                src === selectedImage
                  ? "border-[#A94D6B] bg-[#FFF0F4]"
                  : "border-[#EEDFE3] bg-white hover:border-[#C76E8B]"
              }`}
            >
              {failedImages.includes(src) ? (
                <span aria-hidden="true" className="text-sm text-gray-600">{index + 1}</span>
              ) : (
                <Image src={src} unoptimized={src.startsWith('/api/product-images/file/')} alt="" fill sizes="72px" className="object-contain p-2"
                  onError={() => setFailedImages((current) => current.includes(src) ? current : [...current, src])}
                />
              )}
            </button>
          ))}
        </div>
      )}
      {gallery.length > 1 && (
        <figcaption aria-live="polite" className="mt-2 text-xs text-gray-600">
          Image {selectedIndex + 1} of {gallery.length}
        </figcaption>
      )}
    </figure>
  );
}
