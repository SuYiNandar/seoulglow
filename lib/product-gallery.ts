// Keep the original image first. Ignore malformed entries, remote URLs and
// duplicates without changing the product record or inventing extra images.
export function getGalleryImages(image: unknown, images: unknown): string[] {
  const candidates = [image, ...(Array.isArray(images) ? images : [])];
  const paths = candidates.filter((path): path is string =>
    typeof path === "string" && path.trim().startsWith("/") &&
    !path.trim().startsWith("//") && !path.includes("\\") && path.trim().length > 1
  ).map((path) => path.trim());
  return Array.from(new Set(paths));
}

export function getNextGalleryIndex(
  key: string,
  index: number,
  length: number,
): number | null {
  if (key === "ArrowRight") return (index + 1) % length;
  if (key === "ArrowLeft") return (index - 1 + length) % length;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  return null; // Native buttons already support Tab, Enter and Space.
}
