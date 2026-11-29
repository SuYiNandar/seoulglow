# SeoulGlow refactor: final A–H report

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Date: November 26, 2026. Submission deadline: November 30, 2026.

All six refactoring batches are complete. The application still builds, all 162 automated tests pass, and no remote Supabase data, migration, deployment, commit, or push was performed. This report describes the refactor. The earlier database and live-verification audit remains in [final-audit.md](final-audit.md); its November 22 test count is superseded by this report.

## A. Objectives and constraints

The goal was to turn large page files into small, understandable TypeScript/React modules without changing what the user sees or what the application does.

Constraints that were preserved:

- Keep the Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, and Supabase stack.
- Keep the exact cream/pink visual design, wording, navigation, dialogs, and accessible labels.
- Keep all existing tests passing and do not edit tests to hide regressions.
- Keep server-side authentication and authorization checks in pages and API routes.
- Keep cart, wishlist, customer orders, customer reviews, and most admin sections browser-local or simulated, as documented.
- Never expose a service-role key, change a role, apply a migration, write remote data, deploy, or commit without explicit approval.
- Preserve uncommitted work and existing environment files.

## B. Final architecture

```text
app/
  page.tsx, shop/, products/[id]/          storefront pages
  cart/, wishlist/, checkout/, orders/     browser-local shopping flow
  login/, register/, forgot-password/      Supabase Auth pages
  reset-password/, auth/                   recovery and callback routes
  admin/                                   protected admin pages and errors
  api/                                     auth, catalog, image, and admin endpoints
components/
  home/, shop/, product-details/           storefront presentation
  cart/, checkout/, orders/, wishlist/     plain markup renderers
  auth/                                    shared auth UI
  admin/products/, admin/orders/           extracted admin workspaces
  admin/customers/, admin/reviews/
  admin/dashboard/
context/                                   cart, wishlist, admin demo state
data/                                      fixtures and isolated demo records
lib/
  catalog/                                 live catalog query, mapping, client hook
  product-images/                          validation, upload, public images, admin API
  auth/                                    guards, redirects, validation, API parsing
  storage/validation/, stores/             browser storage contracts and stores
  cart/, checkout/, wishlist/, reviews/    flow helpers
  admin-demo/                              simulated admin models and metrics
tests/                                     Node test runner suites
docs/                                      audit, professor guide, this report
supabase/migrations/                       schema, RLS, image-management migration
```

The important dependency direction is:

```text
page/component -> hook or controller -> pure helper -> storage/API adapter
API route -> auth guard -> product-image or catalog helper -> Supabase
```

## C. Refactoring by batch

| Batch | Before | After |
| --- | --- | --- |
| 1. Shared logic and data | Large admin fixtures and storage modules mixed types, labels, validation, and records. | `data/admin-demo/` and `lib/admin-demo/` split by responsibility; `lib/storage/validation/` split by record type; original facade paths re-export the new modules. |
| 2. Storefront | Large homepage, shop, product-details, gallery, and review files. | `components/home/`, `components/shop/ShopContent.tsx`, `components/product-details/ProductDetails.tsx`, `lib/catalog/shop-filters.ts`, `lib/product-gallery.ts`, and `lib/reviews/review-state.ts`. |
| 3. Cart, wishlist, checkout, orders | Page files contained controller logic, markup, and persistence. | `lib/cart/`, `lib/wishlist/`, `lib/checkout/`, and plain renderers under `components/cart/`, `components/wishlist/`, `components/checkout/`, and `components/orders/`. |
| 4. Auth and Supabase | Auth data-access code and repeated form/request logic. | `lib/auth/` split into types, context, guards, redirects, request parsing, login errors, and hooks; shared `components/auth/` UI. |
| 5. Admin workspace | `AdminProducts` 808 lines, `AdminOrders` 583, `AdminCustomers` 455, `AdminReviews` 452, `AdminDashboard` 321. | Product form, catalog, filters, and counts extracted. Order, customer, review, and dashboard sections split under `components/admin/`. Final sizes: 371, 135, 130, 127, and 94 lines. |
| 6. API routes, errors, docs | One 145-line admin product route, terse image routes, product error used `reset`, and stale documentation. | Admin route is 17 lines over `lib/product-images/admin-api.ts` and `admin-request.ts`; public image mapping moved into `lib/product-images/public.ts`; image file route formatted; product error uses `retry`; docs updated. |

The admin-product split deliberately keeps plain render functions for catalogs and filters. The component test harness expands only `children`, `action`, and `actions` props, so replacing tested inline markup with hidden custom components would change the test tree. `ProductForm` remains a real component because the tests inspect its props and dialog behavior.

## D. Preserved features and evidence

| Area | Evidence |
| --- | --- |
| Homepage and shop | Search, category URL state, price sorting, featured collections, and category links remain covered by regression tests. |
| Product details | One heading, rating directly below it, description section, gallery keyboard controls, wishlist/cart controls, reviews, and related products remain in the expected container order. |
| Gallery | Default image, optional images, deduplication, fallback, thumbnail selection, arrow/Home/End keys, and focus behavior remain tested. |
| Reviews | Add, edit, delete, validation, rating updates, stale-write conflicts, storage failure, and cross-tab locking remain tested. |
| Cart and wishlist | Add, remove, quantity, retired-item preservation, changed-price acceptance, storage failure, and subscriber updates remain tested. |
| Checkout and orders | Field validation, focus management, totals from latest cart, save-before-clear, clear failure, duplicate-submit locking, and order history remain tested. |
| Auth | Login error classification, email normalization, role lookup, redirect safety, cross-origin rejection, session endpoint, cookie refresh, and logout remain tested. |
| Admin products | Loading, retry, empty, create, retire, conflict, removed-product, and mobile/desktop action behavior remain tested. |
| Admin demo sections | Fixtures, filters, metrics, state transitions, and isolation from customer storage and remote services remain tested. |
| Public catalog and images | Active-only query, explicit fields, satang conversion, safe image paths, no-store responses, empty-vs-error states, and client failure handling remain tested. |
| Image uploads | Real JPEG/PNG/WebP decoding, size and animation rejection, five-image limit, primary ordering, sanitized WebP upload, creation retry key, cleanup, and retirement remain tested. |

## E. Security and data-integrity decisions

- Admin pages and every admin API method re-check the Supabase user and the database profile role. A browser value cannot grant admin access.
- The public catalog uses the anonymous/publishable client and filters `status = 'active'`. It never uses the service-role key.
- Admin POST and PATCH check the request origin. Auth routes reject cross-origin and missing-Origin requests before contacting Supabase.
- Public product responses omit edit versions, creation keys, timestamps, and storage metadata.
- Public image URLs accept only local product paths or the storage proxy path. The image proxy validates the storage path pattern and checks admin authorization only when a private image needs a fallback read.
- Uploaded files are checked by extension, MIME type, byte size, decoded format, dimensions, and animation, then re-encoded to WebP. The multipart request is bounded to 26 MB.
- The SQL RPC saves product fields and the ordered image list together, uses row locks, checks the expected version, and uses a creation key to make retries safe.
- Uploaded files are deleted only after a definite rollback or a successful metadata commit. Uncertain transport failures keep files to avoid deleting a possibly committed image.
- Cart, wishlist, orders, and reviews remain explicitly browser-local. Admin dashboard/orders/customers/reviews remain isolated simulations. The report does not claim those are database-backed.

## F. Verification results

Run from `./seoulglow`:

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed with zero errors and zero warnings. |
| `npm test` | Passed: 162 tests, 0 failed, 0 skipped. |
| `npm run build -- --webpack` | Passed: TypeScript check and 32/32 static pages generated. |
| Targeted `node --test tests/product-images.test.mjs` | Passed: 16/16. |
| Targeted admin/product/catalog tests | Passed: 35/35 in the combined targeted run. |
| `git diff --check` | Previously passed for tracked diffs; the repository still contains the pre-existing untracked source tree. |

The tests use Node's built-in runner, a local TypeScript transpile loader, mocked Supabase modules for route tests, simulated React hooks for UI-handler tests, and real image decoding for upload validation. They do not replace a real browser, real Supabase Auth, or a real Storage upload.

## G. Remaining limitations

1. The connected Supabase project still needs the additive image-management migration before live admin create/edit/retire/upload can be certified. Do not apply it without review and explicit approval.
2. Admin product writes are covered by mocked route tests, not a live authenticated browser session.
3. Default Turbopack builds have an environment-specific worker/port permission issue in this workspace. The verified production build uses `--webpack`.
4. Full responsive, keyboard, screen-reader, and authenticated admin rehearsal in a real browser remains outstanding.
5. Customer cart, wishlist, orders, and reviews are not account-linked or stored in PostgreSQL. Customer orders do not appear in the admin order table.
6. Admin dashboard, orders, customers, and reviews are fictional in-memory demos and reset on reload.
7. There is no real payment, server-side order transaction, application-level auth rate limiting, database pagination, or automated browser test suite.
8. The prior dependency install reported moderate npm audit findings; no broad dependency upgrade or automatic audit fix was attempted.

## H. Submission and demonstration checklist

1. Run the four verification commands in section F on the presentation machine.
2. Use a fresh browser profile so existing cart, wishlist, order, and review data is not erased.
3. Demonstrate the live shop, search/category/price sorting, product gallery, cart, checkout validation, and browser-local order history.
4. Explain the persistence boundary before showing admin data: products/images and auth are intended for Supabase; customer shopping state is local; other admin sections are simulations.
5. Do not demonstrate live admin saves until the image-management migration has been reviewed, applied with approval, and the authenticated CRUD rehearsal has passed.
6. Open these files in VS Code for the code explanation:
   - `app/shop/page.tsx` and `components/shop/ShopContent.tsx`
   - `components/ProductCard.tsx`
   - `app/products/[id]/page.tsx` and `components/product-details/ProductDetails.tsx`
   - `context/CartContext.tsx` and `lib/cart/use-cart-controller.ts`
   - `lib/demo-checkout.ts`
   - `lib/auth/dal.ts` and `lib/auth/guards.ts`
   - `app/api/admin/products/route.ts`, `lib/product-images/admin-api.ts`, and `lib/product-images/admin-request.ts`
   - `lib/product-images/server.ts` and the image-management migration
7. Use [code-explanation-for-professor.md](../professor/code-explanation-for-professor.md) for the walkthrough and [presentation-guide.md](../professor/presentation-guide.md) for the short demonstration sequence.
8. Do not deploy, commit, push, reset Git, clear browser storage, or apply remote SQL unless explicitly requested.
