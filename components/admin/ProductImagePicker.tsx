'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { IMAGE_ACCEPT, MAX_PRODUCT_IMAGES, makePrimary, removeImage, selectionError, type SelectedProductImage } from '@/lib/product-images';
import { adminSecondaryButtonClass } from './AdminUi';

type Props = { images: SelectedProductImage[]; onChange: (images: SelectedProductImage[]) => void; disabled?: boolean };
export default function ProductImagePicker({ images, onChange, disabled = false }: Props) {
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const allocated = useRef(new Set<string>());
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { const urls = allocated.current; return () => { urls.forEach(URL.revokeObjectURL); urls.clear(); }; }, []);

  function release(image: SelectedProductImage) {
    if (allocated.current.delete(image.url)) URL.revokeObjectURL(image.url);
  }
  function select(files: File[], replaceIndex?: number) {
    if (disabled) return;
    const problem = selectionError(images.length, files, replaceIndex !== undefined);
    if (problem) { setError(problem); return; }
    const additions = files.map(file => {
      const url = URL.createObjectURL(file); allocated.current.add(url);
      return { key: crypto.randomUUID(), url, file };
    });
    if (replaceIndex === undefined) onChange([...images, ...additions]);
    else { release(images[replaceIndex]); onChange(images.map((image, index) => index === replaceIndex ? additions[0] : image)); }
    setError('');
  }
  return (
    <section aria-labelledby="product-images-heading" className="rounded-2xl border border-[#E8D5DC] bg-[#FFF9F7] p-4 sm:p-5">
      <h3 id="product-images-heading" className="font-serif text-xl font-semibold text-[#442B35]">Product Images</h3>
      <p id="product-images-help" className="mt-2 text-sm leading-6 text-[#7A6B66]">Up to 5 JPG, PNG or WebP images. The complete upload must fit within 4 MiB, including form data. Choose one primary image for product cards. Changes upload only when you save.</p>
      <div
        onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); select(Array.from(event.dataTransfer.files)); }}
        className={`mt-4 rounded-xl border-2 border-dashed p-5 text-center ${dragging ? 'border-[#A94D6B] bg-[#F8E8ED]' : 'border-[#DFC7D0] bg-[#FFFCF8]'}`}
      >
        <input ref={input} id="product-image-files" type="file" accept={IMAGE_ACCEPT} multiple disabled={disabled}
          aria-describedby="product-images-help product-images-error" className="sr-only"
          onChange={event => { select(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
        <button type="button" disabled={disabled || images.length >= MAX_PRODUCT_IMAGES} onClick={() => input.current?.click()} className={`${adminSecondaryButtonClass} disabled:opacity-50`}>Choose images</button>
        <p className="mt-2 text-xs text-[#806B63]">or drag and drop here · {images.length}/5 selected</p>
      </div>
      <p id="product-images-error" role="alert" className="mt-2 text-sm text-red-700">{error}</p>
      <ol className="mt-3 grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3">
        {images.map((image, index) => (
          <li key={image.key} className="min-w-0 rounded-xl border border-[#E8D5DC] bg-white p-3">
            <div className="relative h-32 overflow-hidden rounded-lg bg-[#F5F0E9]">
              <Image src={image.url} alt={`Product image ${index + 1}${index === 0 ? ', primary' : ''}`} fill unoptimized sizes="160px" className="object-contain p-2" onError={() => setError('An image preview could not load. Replace it or try again.')} />
            </div>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-[#704A58]">
              <input type="radio" name="primary-product-image" checked={index === 0} disabled={disabled} onChange={() => onChange(makePrimary(images,index))} />
              {index === 0 ? 'Primary image' : 'Make primary'}
            </label>
            <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-[#E8D5DC] text-sm text-[#704A58] focus-within:outline-2 focus-within:outline-[#A94D6B]">
              Replace<span className="sr-only"> image {index + 1}</span>
              <input type="file" accept={IMAGE_ACCEPT} disabled={disabled} className="sr-only" onChange={event => { select(Array.from(event.target.files ?? []),index); event.target.value = ''; }} />
            </label>
            <button type="button" disabled={disabled} aria-label={`Remove image ${index + 1}`} className="mt-1 min-h-11 w-full text-sm text-[#9E3E38] hover:underline" onClick={() => { release(image); onChange(removeImage(images,index)); setError(''); }}>Remove</button>
          </li>
        ))}
      </ol>
      {!images.length && <p className="text-sm text-[#806B63]">No images selected. The product will use the image-unavailable fallback.</p>}
    </section>
  );
}
