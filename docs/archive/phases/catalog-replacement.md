# Korean beauty catalog replacement

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

The active catalog uses IDs 101–107. All prices are the requested illustrative Thai-baht demo prices, not verified retail prices. The premium UI and optional `images` gallery field are retained.

## Active products and required photographs

The user has supplied seven photographs, now connected at the paths below. Each was visually inspected: the product/size labels match the catalog, including Peripera's explicit #03 Rose In Mind label and dasique's explicit 01 Sugar Brownie label. The images were not renamed, edited or replaced. Existing missing/broken-image fallbacks remain available.

| ID | Product | Demo THB | Assigned filename in public/products |
| --- | --- | ---: | --- |
| 101 | ANUA Heartleaf 77 Soothing Toner, 250ml | 590 | anua.jpeg |
| 102 | SKIN1004 Madagascar Centella Ampoule, 100ml | 690 | cen.jpeg |
| 103 | Torriden DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml | 550 | torriden.jpeg |
| 104 | ROUND LAB 1025 Dokdo Cleanser, 150ml | 490 | roung.jpeg |
| 105 | Isntree Hyaluronic Acid Watery Sun Gel, 50ml | 550 | isntree.jpeg |
| 106 | Peripera original Ink Mood Glowy Tint, #03 Rose In Mind | 350 | ink.jpeg |
| 107 | dasique Shadow Palette #01 Sugar Brownie | 990 | sugar.jpeg |

All assigned files now exist. Their original filenames are wired in `PRODUCT_IMAGES`. See [the image integration guide](../../../public/products/README.md) for maintenance and extra-gallery instructions. The Peripera and dasique photos contain promotional text/backgrounds, which are deliberately preserved.

Homepage Featured Products explicitly uses 101, 103, 106, 107 in that order. Best Sellers retains its existing demo section and reads the new catalog. Search and sorting use the same catalog; category filters are Skincare, Sun Care and Makeup. The homepage's retired Lip Care/Body Care category links were replaced with Sun Care, using a neutral background because no matching category asset was available. Existing generic hero/category artwork was not relabeled as one of the new products.

## Identity and description references

These pages were used to verify product identity and restrained descriptions, not as image-reuse licenses:

- [ANUA Heartleaf 77 Soothing Toner](https://anua.com/products/heartleaf-77-soothing-toner)
- [SKIN1004 Madagascar Centella Ampoule](https://www.skin1004.com/collections/best-sellers/products/skin1004-madagascar-centella-ampoule)
- [Torriden DIVE IN Serum](https://torriden.us/products/dive-in-serum)
- [ROUND LAB 1025 Dokdo Cleanser](https://roundlab.com/products/1025-dokdo-cleanser)
- [Isntree Hyaluronic Acid Watery Sun Gel 50ml](https://isntree-global.com/products/isntree-hyaluronic-acid-watery-sun-gel-50ml)
- [dasique 01 Sugar Brownie](https://dasique.com/products/eye-shadow-palette-sugar-brownie)
- [Peripera shade-specific image reference](https://www.jskbeauty.net/products/peripera-ink-mood-glowy-tint-4g-7color): the inspected image explicitly labels the original tube and swatch “#03 Rose In Mind.” It was downloaded only to temporary storage for inspection, not reused in the project.
- [Peripera official page](https://clubclio.shop/products/peripera-ink-mood-glowy-tint): the current page has a newer Mood Glowy Tint lineup where Rose In Mind is numbered 09. Do not substitute that packaging for the original Ink Mood Glowy Tint #03 selected here.

Public availability is not proof of reuse permission. For example, [Torriden's terms](https://torriden.us/policies/terms-of-service) require express written permission for reproduction. No general image-reuse grant was established for this implementation.

## Existing browser data

No localStorage migration, reset, or deletion runs on load. Storage keys stay unchanged.

- `data/retired-products.ts` preserves IDs 1–7 and their previous names/prices only as a reference for saved items. They are not active products and cannot be newly added.
- Recognized old cart snapshots stay visible as retired/unavailable, without a product link, replacement photo or quantity controls. Users can explicitly remove them. Their saved subtotal remains visible, and checkout is unavailable until they are removed.
- Checkout independently rechecks the latest cart inside its existing coordination lock and refuses retired items before writing an order or clearing anything. This also protects stale checkout instances and direct navigation to checkout.
- Old wishlist IDs remain visible as retired names with explicit removal controls. Adding new favorites preserves old entries.
- Order history renders saved item names, prices, quantities and totals rather than resolving names from the active catalog. Historical orders remain intact when new orders are added.
- Reviews remain in their original per-product keys. For example, `seoulglow-reviews-1` is never attached to product 101. Old review keys are left untouched; the active UI does not expose retired review editing.
- Unknown/malformed records still trigger the existing safe-write block; they are never silently repaired or dropped.
- Old `/products/1`–`/products/7` bookmarks return not-found rather than redirecting to a different product.
- An already-open old-version tab should be refreshed before use. A purely local demo cannot update JavaScript already running in another old tab. Existing Web Locks still coordinate current checkout instances; without Web Locks the existing cross-tab limitation remains.

## Verification and Mac checklist

Automated coverage includes exact catalog contents, featured order, asset existence/placeholder text, all seven page components, related IDs, search/category/sort behavior, new purchases, mixed retired/current records, read-without-write behavior, locked checkout rejection, retry, historical orders and review isolation. Existing SSR snapshot and Navbar hydration regressions remain in the suite.

1. Refresh all SeoulGlow tabs so they run the new catalog. Keep your usual hostname and port to access existing browser data; different ports have separate localStorage.
2. Run `npm run dev` on your usual port, or run `npm run build` then restart `npm run start` after stopping an old production server.
3. Confirm Featured Products shows ANUA, Torriden, Peripera and dasique. Search each brand, filter Sun Care, and sort both price directions.
4. Visit `/products/101` through `/products/107`. Check names, sizes/shade, prices, the supplied photographs, quantity controls and related products.
5. With existing old saved data, verify retired cart/wishlist entries are labeled clearly, have no links to new products, and persist across refreshes. Do not clear browser storage. Verify historical orders still show their original names and totals.
6. Add a new product; verify old entries remain. Attempt checkout with a retired item: it must not save an order or clear the cart. Remove retired entries only if you want them removed, then verify checkout of new items.
7. Create/edit/delete only a disposable new review, check its rating, and verify old product reviews do not appear on new products.
8. Check Chrome Console after a hard refresh for hydration errors, and check the homepage/shop at desktop, tablet and mobile widths. No full browser purchase or destructive review flow is performed automatically against your existing data.

### Catalog replacement verification (before image integration preparation)

- `npm test`: 77 passed, 0 failed (69 existing tests updated to the new catalog plus 8 catalog/retirement regressions).
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed; the seven active product routes were generated successfully.
- Built app HTTP checks: homepage, shop, product routes 101–107 and the placeholder SVG all returned 200. Each product response contained its exact title and placeholder alt text.
- Retired route 1 rendered not-found behavior; its first streamed response started with 200, and a subsequent request returned 404. No new product alias is created. Tests assert not-found behavior for all retired IDs 1–7 rather than requiring a particular streaming status.
- Chrome production smoke check: featured order and placeholders displayed correctly; navigation to product 106 displayed the original #03 Rose In Mind identity. The console contained 0 messages after reloading that product page. This is a representative hydration check, not an exhaustive browser guarantee for every stored-data condition.
- Existing browser data was not seeded, cleared, or modified during browser verification. Historical-data scenarios were exercised with isolated in-memory test storage.
- Manual verification still needed: your real saved data, full browser checkout/review flows, all responsive widths, and exact photo matching after permitted assets are supplied.

### Supplied-photo integration verification

- All seven supplied JPEGs were visually inspected and connected using their original filenames. Product sizes and the Peripera #03 Rose In Mind / dasique #01 Sugar Brownie labels match. SHA-256 checks confirm that no supplied JPEG bytes changed.
- Restored `public/products/image-unavailable.svg`, which was missing and caused the first test run to fail. Cards/cart retain this fallback; gallery fallback and optional additional views are unchanged.
- `npm test`: 82 passed, 0 failed after restoring the fallback. Mapping tests also verify that each mapped file exists and has a JPEG signature.
- `npm run typecheck` and `npm run lint`: passed.
- Final `npm run build` attempt was blocked by Turbopack's local worker port binding restriction (`Operation not permitted`), including a retry with elevated execution. No production build success is claimed for the final state.
- On the existing local preview at port 3101, all seven original image URLs and all seven Next.js optimized image URLs returned HTTP 200. Original response bytes matched the supplied files. Product routes 101–107 returned HTTP 200 and contained their expected filenames.
- Chrome visibly rendered all seven photos in the shop. The preview also reported a hydration mismatch on ProductCard wishlist buttons (`disabled` server/client values); no image-source mismatch was reported. Wishlist/store logic was not changed in this photo-only task.
- Homepage, detail-page and related-card visual checks remain incomplete: native browser automation lost access to the preview window. Verify those views and responsive widths locally; successful page/image HTTP responses and component tests do not replace those visual checks. Recheck the wishlist hydration warning on a clean restart.
