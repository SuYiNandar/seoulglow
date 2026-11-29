# SeoulGlow product photographs

> Static-asset reference. The current storefront reads active products and ordered images from Supabase. Editing `data/products.ts` alone does not update the live catalog. The instructions below preserve the original static-photo integration; use the authorized admin product/image workflow for database-backed gallery changes. Preserve the listed asset filenames and image permissions.

The seven user-supplied JPEG photographs are connected through `PRODUCT_IMAGES` in `data/products.ts` using their original filenames. Do not rename the files; `roung.jpeg` is intentionally spelled exactly as supplied.

| Product ID | Exact filename | Required product/variant |
| --- | --- | --- |
| 101 | `anua.jpeg` | ANUA Heartleaf 77 Soothing Toner, 250ml |
| 102 | `cen.jpeg` | SKIN1004 Madagascar Centella Ampoule, 100ml |
| 103 | `torriden.jpeg` | Torriden DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml |
| 104 | `roung.jpeg` | ROUND LAB 1025 Dokdo Cleanser, 150ml |
| 105 | `isntree.jpeg` | Isntree Hyaluronic Acid Watery Sun Gel, 50ml |
| 106 | `ink.jpeg` | Peripera **original Ink Mood Glowy Tint #03 Rose In Mind**, not the newer Mood Glowy Tint #09 |
| 107 | `sugar.jpeg` | dasique Shadow Palette **#01 Sugar Brownie** |

All seven files were opened and visually inspected. ANUA shows 250ml, SKIN1004 shows 100ml, Torriden shows 50ml on its box, ROUND LAB shows 150ml on its box, and Isntree shows 50ml. Peripera explicitly labels #03 Rose In Mind, and dasique explicitly labels 01 Sugar Brownie. No visual product/variant mismatch was found.

All files retain their original pixels, dimensions and filenames. Peripera and dasique are promotional compositions with text/backgrounds rather than isolated packshots; `object-contain` preserves the whole composition. Existing photographs of retired products remain untouched.

## Maintain or update the files

1. Supply your own photos or files with established reuse permission. Keep permission/source records with the project documentation.
2. Keep JPEG files at the exact lowercase filenames above. For PNG or WebP files, keep the correct extension and update only the corresponding `PRODUCT_IMAGES` path; do not merely rename PNG/WebP bytes to `.jpg`.
3. Restart the development server after adding public assets if it does not detect them. For production, rebuild and restart the app with the new assets included.
4. Hard-refresh the page (Command+Shift+R on Mac). A page that has already recorded an image failure retries on a fresh mount/reload, not by polling the filesystem.
5. Check the homepage, `/shop`, and `/products/101` through `/products/107`. Images use `object-contain`; source backgrounds and internal whitespace are preserved. Prefer consistent backgrounds/padding when providing the photographs.

## Missing or broken images

Cards and cart images switch to the existing `image-unavailable.svg` on load failure. The product gallery keeps its existing text fallback; failed thumbnails display their image number, and other images remain selectable. Missing requests may appear as 404/image-loader errors in development until files are supplied; they do not change shopping data.

The same initial source is rendered on the server and client. Image error state is local to the component and is never stored in localStorage. A failure in one photo does not prevent the other photos from displaying.

## Additional gallery views

The existing optional `images` array still works. Supply genuine additional photographs of the same product, size and shade, then list their local paths on that product record, for example:

```ts
image: PRODUCT_IMAGES[101],
images: [
  "/products/anua-heartleaf-77-toner-250ml-back.jpg",
  "/products/anua-heartleaf-77-toner-250ml-detail.jpg",
],
```

These example extra files have not been created. The main image stays first, duplicate paths are removed, and a single image does not produce a redundant thumbnail. Keyboard navigation is preserved.

## Torriden title

Torriden's card heading is `DIVE-IN Serum, 50ml`. Its full name remains in the heading's accessible label and title, the product detail page, and saved cart/order snapshots. Prices, IDs and shopping logic are unchanged.
