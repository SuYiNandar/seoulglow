# SeoulGlow final audit and verification

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Audit date: November 22, 2026. Submission deadline: November 30, 2026.

> Final refactor update, November 26, 2026: all six refactoring batches are complete. Current checks are 162 passing tests, a clean typecheck, a clean lint run, and a successful 32-page `npm run build -- --webpack`. See the [final A–H refactor report](refactor-final-report.md) and the [code explanation for the professor](../professor/code-explanation-for-professor.md). The 157-test references below describe the earlier November 22 audit and are retained as historical evidence.

The customer catalog now reads active Supabase products throughout the shopping flow. Live read-only checks returned the seven active IDs 101–107 and excluded retired IDs. TypeScript, ESLint, and 157 automated tests pass. The project is **not yet fully demonstration-ready**: the connected database is missing the image-management migration columns, Turbopack is blocked by a local worker permission error, and full responsive/authenticated browser testing remains outstanding. The Webpack production build and desktop shop styling are now verified.

Existing uncommitted work, products, users, orders, browser storage keys, and image files were preserved. No remote data was written, no migration was applied, and nothing was deployed. This report describes this audit's changes, not all pre-existing Git differences.

## A Code audit

| Severity | Finding and root cause | Change or remaining action |
| --- | --- | --- |
| P0 | Shop, homepage, details and related products used the static fixture array. Admin saves could not update the customer catalog. | Added a shared active-only public query and API, live client loading, and dynamic product details. Removed fixed route generation. |
| P0 | Cart and wishlist validators recognized only fixture IDs; new database products could be rejected or disappear after reload. | Snapshot validation now supports positive safe-integer IDs; additions validate live products. Legacy retired snapshots remain intact. |
| P0 | Checkout checked static IDs and could accept a product retired or repriced in Supabase. | Re-fetch the active catalog inside checkout coordination. Reject unavailable or changed items; preserve the cart and require explicit price/detail acceptance. |
| P0 remaining | Remote `products.image_version`, `products.image_create_key`, and `product_images.storage_path` are absent. Read-only checks returned HTTP 400, PostgreSQL code `42703` for each. Existing admin APIs select these columns. | Existing additive migration `20261119000100_product_image_management.sql` is required. Not applied. Review instructions below; live create/edit/retire/upload cannot yet be certified. |
| P1 | Floating-point subtotal addition could produce values such as `0.30000000000000004`. | Sum rounded integer satang, divide once for display. Regression test added. |
| P1 | Database failures needed clear UI states and no silent fixture fallback. | Catalog loading, empty, error and retry states; detail error and unavailable-product pages. Admin loading/error now avoids showing the sample catalog as live results. |
| P1 | Product cards and gallery separately fetched image metadata while product identity/price came from another source. | Use ordered images from the same product snapshot. Existing fallback images and gallery keyboard controls remain. Public image fetches explicitly use no-store. |
| P1 | Public image URLs could point to unsupported hosts or unrelated internal routes if a database row contained a bad URL. | Public mapping accepts supplied local image paths and the storage image proxy; otherwise uses the existing placeholder. |
| P1 | “Best Sellers” had no sales-query basis; storefront storage scope was unclear. | Renamed to “Explore the Collection”; cart, wishlist, checkout, orders and reviews explicitly identify browser-only demo persistence. |
| P1 remaining | Production build cannot start the Turbopack CSS worker's local port in this execution environment. | `npm run build` fails with `EPERM` even after an elevated retry. Re-run in a terminal that permits worker process/port creation before deployment. |
| P1 remaining | No connected browser or authenticated admin session was available. | Desktop/mobile, keyboard, login/recovery, and real admin mutations still require the manual rehearsal below. |
| P2 | Other admin sections use isolated in-memory fixtures; reviews and orders are not account-linked. | Kept the existing scope and labels. Database tables alone do not make those UI features database-persisted. |
| P2 | Full generated Supabase types, database pagination, application-level auth rate limiting and automated browser tests are absent. | Useful later improvements. The seven-product collection currently fits the single public query; reassess pagination before a larger catalog. |

### Security and architecture review

The public catalog uses the anon/publishable client with no user cookie or service-role key. It selects public fields explicitly and filters `status = 'active'`; anonymous RLS independently hid retired products in a direct query without that filter. API responses omit image edit versions, creation keys, timestamps and storage metadata. Client state is not trusted as real payment or order authorization.

Admin pages and each admin API method independently verify the authenticated user and the database profile role. Product mutations check request origin. Existing SQL grants prevent customer role changes. Auth redirects reject external destinations, and auth/admin responses use no-store headers. Missing configuration produces unavailable states rather than granting access.

The existing upload path checks extension, MIME type, size, pixel count, decoded image format and animation, then re-encodes to WebP and strips metadata. At most five images are accepted. The route bounds multipart input to 26 MB. The SQL RPC uses invoker security, admin checks, row locks, expected versions, and a creation key for retry safety. Product fields and ordered image metadata commit together. Cleanup avoids deleting uploaded files when commit status is uncertain. These protections were retained and tested with mocks/real image decoding; remote SQL and Storage definitions still need verification.

Server Components render the product shell and query-backed details below Suspense. Client Components handle search, quantity changes, forms and storage subscriptions. Catalog reads are request-time and uncached; client collections refresh on mount, focus, and an in-tab save event. Already-open tabs do not receive real-time Supabase updates; revisit/focus or reload them after edits. Add-to-cart and checkout always perform their own fresh availability checks.

## B Files changed by this audit

| File | What changed and why |
| --- | --- |
| `app/api/products/route.ts` | New public GET endpoint; safe 503 errors and no-store responses. |
| `lib/catalog/server.ts` | New shared anonymous active-only query; explicit fields, ordering and timeout. |
| `lib/catalog/products.ts` | New public row mapping, safe image paths, satang conversion and cart comparison. |
| `lib/catalog/client.ts` | New uncached browser API adapter with a timeout and failure handling. |
| `lib/catalog/use-catalog.ts` | New shared pending-request handling and mount/focus refresh subscription. |
| `components/CatalogFeedback.tsx` | New consistent loading/error/retry presentation. |
| `components/HomeProducts.tsx` | New live homepage product sections using database featured ranks. |
| `app/shop/page.tsx` | Live data and database-derived categories; preserve search, category URL and price sorting. |
| `app/page.tsx` | Replace static product selections and unsupported bestseller wording. |
| `app/products/[id]/page.tsx` | Read live products, accept new IDs, reject invalid/unavailable IDs, pass live related data. |
| `app/products/[id]/error.tsx` | New retry UI for product retrieval failures. |
| `app/products/[id]/not-found.tsx` | New friendly unavailable-product message and shop link. |
| `components/RelatedProducts.tsx` | Receive the live active catalog through props. |
| `components/ProductCard.tsx` | Use the live product image snapshot; preserve the card design and fallback. |
| `components/ProductGallery.tsx` | Use the product's ordered images; preserve thumbnails and keyboard behavior. |
| `context/CartContext.tsx` | Validate additions against live data; allow explicit acceptance of changed details. |
| `context/WishlistContext.tsx` | Validate new additions against live data; preserve removal of unavailable saved IDs. |
| `lib/stored-data.ts` | Validate dynamic product snapshots without a fixed active-ID list. |
| `lib/cart-totals.ts` | Sum money in integer satang to avoid floating-point accumulation. |
| `app/cart/page.tsx` | Live product images/status, changed-price notice and acceptance; block unverified checkout. |
| `app/checkout/page.tsx` | Recheck catalog inside checkout coordination and clarify browser-only confirmation. |
| `app/wishlist/page.tsx` | Resolve saved IDs against the live catalog; retain unavailable entries until removal. |
| `app/orders/page.tsx` | Explicit browser-only order-history description. |
| `components/ProductReviews.tsx` | Explicit demo/local review description; preserve review CRUD. |
| `lib/product-images/public.ts` | No-store public Supabase reads, shared by images and catalog. |
| `components/admin/AdminProducts.tsx` | Stop presenting sample products during loading/connection errors; label missing-config demo mode. |
| `app/api/admin/products/route.ts` | Identify the required image migration in the admin service error. |
| `tests/phase1.test.mjs` | Adapt UI fixtures to the catalog boundary; retain existing regressions and add new-ID/retirement/repricing/outage flows. |
| `tests/catalog.test.mjs` | New tests for actual mapping/query/API/client boundaries and decimal totals. |
| `tests/product-images.test.mjs` | Add creation, creation retry and retirement/conflict/authorization coverage. |
| `scripts/verify-live-catalog.mjs` | Repeatable read-only local HTTP integration checks for the current seven-product baseline. |
| `scripts/verify-supabase-readonly.mjs` | Direct anonymous RLS and image-schema checks; never prints credentials or changes data. |
| `docs/supabase-readonly-audit.sql` | Read-only SQL-editor inspection of RLS, functions, grants and bucket settings. |
| `README.md` | Correct architecture/data-source explanation, report links, and avoid overwriting an existing env file. |
| `docs/final-audit.md` | This audit, evidence, file inventory, feature statuses and remaining work. |
| `docs/presentation-guide.md` | Code explanation, professor Q&A, and a demonstration sequence. |

## C Feature status

| Feature | Status | Evidence and limits |
| --- | --- | --- |
| Live shop and public product API | Working and tested | Seven live active products, valid prices/images, no-store headers; search/filter/sort handler tests. Visual behavior not browser-tested. |
| Product details and related products | Working and tested | Live 101/107 pages; retired/missing routes have no purchase controls; new ID supported in mocked flow. |
| Homepage featured collection | Working and tested | Database mapping and component tests; HTTP page check. Database featured rank determines selection. |
| Authentication and recovery | Implemented but not tested live end-to-end | Existing auth unit tests pass; no real login/registration/reset submitted. |
| Admin access protection | Working and tested for checked cases | Anonymous GET/POST/PATCH return 401 live; customer/role checks covered by existing mocks. |
| Admin product CRUD and images | Incomplete against current remote schema | Implementation and mock tests pass; required remote columns are missing. Real persistence/upload remains blocked. |
| Cart and wishlist | Demo/localStorage only | Add/remove/quantity, new IDs, errors, preservation and checkout guards tested. Not account-linked or database-persisted. |
| Checkout and customer orders | Demo/localStorage only | Validation, totals, save-before-clear, locks, errors and historical snapshots tested. No payment or server order creation. |
| Customer reviews | Demo/localStorage only | Add/edit/delete, validation, ratings and conflicts tested. Not verified purchases or account-owned public reviews. |
| Admin dashboard/orders/customers/reviews | Demo/in-memory only | Separate fictional fixtures; reset on reload; do not reflect customer local orders/reviews. |
| Responsive and accessible UI | Partial visual verification | Production desktop shop renders correctly in Chrome. Full mobile, keyboard and authenticated admin rehearsal remains outstanding. |
| Production build/deployment | Webpack verified locally; not deployed | Webpack build and desktop shop CSS pass. Default Turbopack still encounters worker port EPERM. |

## D Actual testing results

| Command or check | Outcome |
| --- | --- |
| Baseline `npm run typecheck`, `npm run lint`, `npm test` | Passed before changes; 136 tests. |
| Final `npm run typecheck` | Passed. |
| Final `npm run lint` | Passed. |
| Final `npm test` | Passed, 157 tests, zero failures/skips (original 150 plus seven regression tests). Uses mocked Supabase and simulated hooks/storage, plus real image decoding. |
| `npm run build` | Failed: Turbopack CSS worker cannot bind a local port, `Operation not permitted (os error 1)`. Previous elevated retries also failed. This run used the new PostCSS pipeline. |
| `npm run build -- --webpack` | Passed, including TypeScript and 32/32 static pages. Compiled CSS and desktop production shop rendering verified. |
| `node scripts/verify-live-catalog.mjs http://127.0.0.1:3101` | Passed against the existing local dev server: seven active products; all product images; nine public routes; anonymous admin guards; retired/invalid IDs. |
| `node --env-file=.env.local scripts/verify-supabase-readonly.mjs` | RLS visibility passed. Schema check intentionally exits 1: all three required image-management columns are missing, code `42703`. |
| `git diff --check` | Passed for tracked diffs. The repository also contains substantial pre-existing untracked work. |
| Browser visual testing | Native Chrome inspection of the Webpack production shop at `http://127.0.0.1:3104/shop`: styled navigation, filters, four-column grid and product images render correctly. No cart/auth/admin mutations performed. Full mobile/keyboard/authenticated testing remains outstanding. |

The tests were updated for the intended database-backed contract, not disabled. The fixture catalog now mocks the network/server boundary in existing UI-handler tests. Separate new tests exercise the real query/mapping/route/client code. No tests wrote to the remote database or existing browser storage.

## E Remaining work before November 30

### 1 Complete the image-management schema

Review [the existing additive migration](../../../supabase/migrations/20261119000100_product_image_management.sql) and [the read-only SQL audit](../../supabase-readonly-audit.sql) in the connected Supabase project's SQL editor. The first two schema/RLS migrations appear at least partly installed because public product reads work; do not replay them blindly. The three image-specific columns were independently confirmed absent.

Before applying anything, inspect migration history and existing RPC/policy/bucket names; check `product_images` has no existing `sort_order` outside 0–4. If a `product-images` bucket already exists, verify that it is private, has the 5 MB limit and allows only WebP; the migration's `ON CONFLICT DO NOTHING` deliberately preserves existing bucket settings. If some objects already exist, reconcile that partial state rather than replaying `CREATE` statements blindly.

After review and explicit approval, apply the existing image migration **once**, as a single transaction (`BEGIN;` then the migration contents then `COMMIT;`) or through your established migration runner. It adds columns, constraints, RPC, triggers and Storage policies; it does not reseed, reset or delete products. Do not run `supabase db reset` or the seed script. No new duplicate migration was created because the required migration is already in the repository.

Then rerun the read-only checks. Expected SQL audit results include invoker-security `save_product_with_images`, authenticated execute permission but no anon execute permission, RLS enabled on all nine application tables, and the four intended Storage policies. Review the full definitions, not just their names. If the schema cache still reports old columns after a successful migration, refresh the API schema cache through the normal Supabase administration workflow.

### 2 Rehearse authenticated CRUD with disposable test data

Use an authorized admin account and a clearly labeled new test product; never overwrite IDs 1–7 or 101–107 for testing. Verify create with image, edit name/price/category, change primary image, replace/remove images, reload persistence, two-editor conflicts, and retirement confirmation. Observe the public shop in a separate customer session after each change. Keep the test record unless deletion is explicitly authorized.

### 3 Verify production and browser behavior

Run `npm run build` in an environment that allows local worker processes and ports, then `npm run start` and the HTTP verification script against its printed origin. At 375px, 768px and 1440px, inspect homepage, long product names, shop controls, gallery, cart, checkout errors, login and admin tables/dialogs. Test Tab/Shift-Tab, focus return, image fallback and narrow-width overflow. Use a fresh browser profile so existing browser data stays intact.

### 4 Confirm auth and deployment configuration

Verify admin/customer login, sign-out, customer denial on admin routes, registration confirmation and password recovery with your own test accounts. Review Supabase allowed redirect URLs and `NEXT_PUBLIC_SITE_URL` for the intended host. Confirm platform auth rate limits before public deployment. Deployment still requires your explicit approval.

### 5 Present the actual persistence boundaries

Use the [presentation guide](../professor/presentation-guide.md). Explain that products, image metadata/uploads and auth are the intended Supabase-backed features; customer carts/wishlists/reviews/orders are browser demos and other admin sections are isolated simulations. Customer local orders will not appear in the admin order table. The deadline does not justify claiming otherwise.

## F Professor preparation

The [presentation guide](../professor/presentation-guide.md) explains the actual components, hooks, props, APIs, CRUD, Supabase queries, auth, relationships, money, image uploads and concurrency. It includes likely questions with short answers and a demonstration sequence. Use it alongside the feature-status table so the presentation accurately distinguishes database-backed features from demos.

## November 22 recovery regression fixes and build follow-up

This section supersedes the interrupted OpenCode recovery audit's TypeScript/build results. Changes are local only. Existing work remains present; no remote SQL, migration, authentication change, product mutation, deployment, commit, push or browser storage clearing was performed.

Files changed in this follow-up:

- `components/admin/AdminProducts.tsx`: removed eight impossible comparisons from four desktop/mobile action buttons. Existing loading/error branches still prevent those actions. Initial load and retry share one pending request; retries show the existing loading UI, clear stale errors and report failures. Retirement also refuses to proceed while persistence is loading or errored, preserving live/demo boundaries and existing missing-product/version conflict handling.
- `tests/admin-products-ui.test.mjs` (new): seven focused simulated-hook tests for pending loading, failed loading, duplicate/rejected/successful retries, empty results, active/retired actions, server retirement conflicts and a product removed during refresh. Existing tests were not changed. These are component-handler tests, not a real-browser React lifecycle or live database test.
- `postcss.config.mjs` (new), `next.config.ts`, `package.json`, `package-lock.json`: installed matching official `@tailwindcss/postcss` 4.3.3 and configured the shared Next.js PostCSS pipeline, replacing the Turbopack-only CSS rule. The original build command still uses Turbopack. No validation or security checks were disabled.
- `docs/final-audit.md` and `docs/presentation-guide.md`: current results and limitations.

Final checks: `npm run typecheck` exit 0; `npm run lint` exit 0 with zero errors/warnings; `npm test` 157 passed, zero failed/skipped. `npm run build` exit 1 due to CSS evaluation worker creating a process/binding a port (`EPERM`). `npm run build -- --webpack` exit 0, including TypeScript and all 32 static pages.

Webpack emitted `.next/static/css/f2f833e091c5e9d1.css` (48,980 characters). Inspection found no raw `@theme`, `@tailwind`, `@apply` or `@utility` directives, and confirmed grid plus responsive four-column utilities. A production server on port 3104 needed elevated local port permission; native Chrome confirmed the shop styles and seven products rendered correctly. This establishes a working local Webpack alternative, not full deployment or cross-device certification. Logs: `/tmp/seoulglow-fix-tests.log`, `/tmp/seoulglow-fix-turbopack.log`, `/tmp/seoulglow-fix-webpack.log` (temporary artifacts).

Remaining issues: default Turbopack environment permission failure; remote image-management migration still unapplied; authenticated admin CRUD unverified/blocked. The dependency installation reported eight moderate npm audit findings; no broad dependency upgrade or automatic audit fix was attempted. Full responsive/accessibility/authenticated rehearsal remains untested in this follow-up.

To reproduce on the Mac in a normal Terminal, stop other builds for this repository, then run:

```sh
cd ./seoulglow
npm run typecheck
npm run lint
npm test
npm run build
```

If Turbopack still fails with worker port EPERM, use the verified supported alternative:

```sh
npm run build -- --webpack
npm run start -- --hostname 127.0.0.1 --port 3104
```

Open `http://127.0.0.1:3104/shop`, and inspect the homepage/shop at 375px, 768px and desktop width without clearing existing browser storage. Stop the preview before rebuilding. Do not deploy until migration review/explicit approval and the remaining authenticated/responsive verification are complete. The migration proposal and verification SQL were not edited or executed during this follow-up.
