# SeoulGlow

A Korean beauty shop built as a Computer Science student project with Next.js App Router, React, TypeScript, and Tailwind CSS. Prices are displayed in Thai baht.

This is an academic demo. Checkout does not charge money, and cart and demo orders stay in the browser. Customer reviews use Supabase, with clearly labelled read-only sample reviews. The public catalog reads active products from Supabase. Supabase Auth provides cookie-based sign-in. Signed-in wishlists use the existing Supabase `wishlist_items` table and are isolated by verified user ID and RLS; guests must sign in to save favorites. Admin product/image CRUD requires the image-management migration; the admin customer directory reads registered customer-role profiles through a read-only API. Admin orders and dashboard metrics use simulated in-memory data. The admin review directory reads shared reviews and labelled samples; hide/restore controls are unavailable under current RLS permissions.

Start with the [documentation index](docs/README.md). For the live code examination, use the [Code Viva Study Guide](docs/CODE-VIVA-STUDY-GUIDE.md), reviewed against sanitized source commit `ed10221`. The [production release record](docs/production-release-report.md), [browser verification report](docs/final-e2e-testing-report.md#current-completion-matrix), and [schema/security comparison](docs/security-schema-verification.md) distinguish completed checks from unverified live write workflows. Historical reports are retained under `docs/archive/`; do not replay migrations or setup SQL based on them.

## Running the project

Use Node.js 24 (the version used for the current checks) and npm.

```bash
npm ci
# Only when .env.local does not already exist:
cp -n .env.example .env.local
npx supabase start
npm run dev
```

For local Supabase, copy the `API_URL` and `ANON_KEY` printed by `npx supabase status -o env` into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local email links. Never add a service-role key to this app.

Open http://localhost:3000. Admin access requires `role = 'admin'` in `public.profiles`. For a production build:

```bash
npm run build -- --webpack
npm run start
```

The application uses system fonts and local images. Building does not require downloading Google fonts. Turbopack still needs permission to start its worker processes and bind local ports.

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

The tests run with Node's built-in test runner and the existing TypeScript compiler; no extra test library is installed. They check storage behavior, validation, checkout, review conflicts, and component event handlers. UI-handler tests simulate React hooks and browser storage. They do not replace browser tests for layout, keyboard focus, native form validation, or hydration.

## Where to find things

| Folder | Responsibility |
| --- | --- |
| `app/` | Storefront pages, auth pages, protected admin pages, and global styles |
| `app/api/auth/` | Login, registration, logout, session, and password endpoints |
| `app/api/admin/` | Admin-only API routes; every route calls `requireAdminApi()` |
| `components/` | Product cards, navigation, auth forms, reviews, and buttons |
| `context/` | Cart, wishlist, and demo admin state |
| `data/` | Historical/demo fixtures, shared product/order types, and isolated admin demo records |
| `lib/catalog/` | Active-product query, public mapping, catalog loading and cart checks |
| `app/api/products/` | Read-only public catalog endpoint |
| `lib/auth/` | Server-side role checks, redirect safety, and validation |
| `lib/supabase/` | Browser/server clients, environment checks, and session refresh |
| `proxy.ts` | Next.js 16 proxy that refreshes Supabase auth cookies |
| `lib/stored-data.ts` | Runtime validation and review-edit conflict checks |
| `lib/browser-store.ts` | Safe reads/writes, subscriptions, and cross-tab locking |
| `lib/stores.ts` | Shared store instances and the React subscription hook |
| `lib/cart-totals.ts` | The item-count and subtotal calculation used by cart and checkout |
| `lib/demo-checkout.ts` | Coordination of the complete demo checkout across components and supported tabs |
| `tests/phase1.test.mjs` | Regression tests for Phase 1, review editing, and later refactors |
| `public/` | Product and category photography |

## Authentication and admin protection

Supabase sessions are stored in cookies by `@supabase/ssr`. The root proxy refreshes expiring sessions, but authorization is always rechecked on the server with `supabase.auth.getUser()` and the caller's `public.profiles.role`. Anonymous users are redirected to `/login`; signed-in customers are redirected to `/unauthorized`. Every Admin API route independently returns `401`, `403`, or `503` through `requireAdminApi()`.

Admin pages, auth pages, and auth/admin API responses send `Cache-Control: no-store`. The admin customer directory reads `profiles` through an admin-guarded, no-store GET endpoint. It supports search, join-date/name sorting and read-only details. Seven display-only demo profiles are explicitly labelled and counted separately; they are not Supabase Auth accounts and are never inserted into the database. Account status, order count and lifetime value are shown as unavailable; account-linked customer orders are not implemented. No customer edit/delete/role-change endpoint is provided. The dashboard's records and mutations remain an isolated client-side demo and are not written to Supabase. Customer cart, checkout and order history remain browser-local. Reviews use authenticated author ownership and the existing Supabase review policies.

## How the important parts work

### Product displays

`lib/catalog/server.ts` reads only active Supabase products using an anonymous client, even when an administrator visits the public shop. Its explicit field list excludes admin metadata. `toCatalogProduct` converts integer satang to THB and orders image URLs. `GET /api/products` serves the client pages with no-store headers; product details use the same server query below Suspense.

`useCatalog` loads the collection on mount and refreshes it on window focus or an in-tab product-save event. Errors show a retry state without a demo-data fallback. Featured products follow the database featured rank; they are not a sales ranking. `data/products.ts` remains a type/placeholder and demo-fixture source, not the public catalog authority. New database IDs do not need a code edit or rebuild.

### Hosted image limits and cache protection

A product can have up to five images. Each save accepts at most **4 MiB for the complete multipart request**, including files, filenames and product fields. Already-saved image references do not resend their files, so larger galleries can be built over multiple smaller saves. The client measures the exact encoded body before sending it; the API also bounds the body stream and returns 413 for oversized uploads. The form keeps its selection after failure. Processed WebP output is capped at 4 MiB per image.

Storage-proxy images load directly with private no-store responses, including failures. They bypass Next's shared image optimizer; only static `/products/` and `/images/` assets are allowlisted for optimization. Fresh requests recheck Storage access, but previously downloaded images cannot be revoked. Existing remote files are preserved, including any files above the new output cap; inspect sizes before claiming hosted delivery is fully verified.

### Cart and checkout

The cart context exposes add, remove, quantity-update, and clear actions. Each action updates the latest validated saved cart. Cart and checkout use `calculateCartTotals`, summing integer satang before converting back to THB. Adding products rechecks live identity and price. Checkout rechecks active availability and saved prices; retired entries remain removable, and price changes require explicit acceptance in the cart. Catalog failure blocks checkout without clearing saved data.

Checkout saves an order before clearing the cart. If saving fails, the cart stays intact. If the cart changes while the order is saving, it is not cleared automatically: the confirmation remains visible with a warning. Customer form fields are currently temporary; the saved demo order contains items, totals, date, ID, and status.

`withDemoCheckoutLock` holds the `seoulglow:checkout` Web Lock around the current-cart read, order save, and conditional cart clear. Overlapping checkout requests are rejected instead of queued, including when the first order saves but its cart cannot be cleared. The existing per-storage-key locks still protect individual writes. The checkout lock has a different name, avoiding recursive acquisition of the same lock.

Without Web Locks, a shared in-memory guard prevents overlapping checkout components in the same tab. A visible message explains that cross-tab coordination is unavailable and asks the customer to use one checkout tab. If the Web Locks API exists but rejects the request, checkout stops instead of silently using the weaker fallback.

This is concurrency protection, not a database transaction or permanent duplicate detection. A crash/reload after order saving but before cart clearing can leave both an order and its cart; check Order History before retrying. An older tab running pre-fix code does not participate in the checkout lock. Reload all tabs after updating the app.

### Reviews and editing

`ProductReviews` owns the form state and save/delete/edit actions. Registered users submit reviews through `/api/reviews`; the existing database trigger supplies trusted authorship. Public feeds exclude hidden reviews except an author’s own private view. Admin reads use `/api/admin/reviews`. Demo samples are labelled, read-only source data, never inserted into the remote database. Legacy browser review values remain untouched and are not automatically published or assigned to an account. `ReviewEditForm` only renders the editing controls and calls the callbacks it receives. `ProductRating` reads the same shared reviews and calculates their average.

An edit keeps a copy of the review as it was when editing started. Just before saving, `applyReviewEdit` compares that copy with the latest snapshot. Database edits and deletions additionally match the verified user ID and expected `updated_at` value. A changed or deleted review produces a conflict instead of an overwrite. “Load latest version” replaces the unsaved draft only when the customer requests it.

### Why the storage code is more careful than a normal form

- **Validation:** TypeScript checks code, but saved browser data can still be malformed. Validators check the actual values before rendering or writing them.
- **Data preservation:** Invalid data is never automatically deleted or rewritten. Valid entries can be displayed, but unsafe writes are blocked with a message.
- **React subscriptions:** `useSyncExternalStore` connects React to storage. The server returns a stable empty/loading snapshot; the browser then reads its own saved data.
- **Cross-tab updates:** Storage and focus events refresh other open tabs. Event listeners are removed when no components are subscribed.
- **Web Locks:** Supported browsers serialize writes from different tabs. The fallback re-reads immediately before writing but cannot guarantee atomic writes across tabs.
- **Busy refs and state:** A ref blocks a second action immediately, before React has re-rendered. State controls disabled buttons and visible feedback. Both serve a purpose.

The local cart, order and review keys stay unchanged: `seoulglow-cart`, `seoulglow-orders`. Legacy `seoulglow-reviews-{productId}` values are preserved but no longer serve the shared review UI. The legacy `seoulglow-wishlist` value is preserved untouched but is no longer displayed or automatically assigned to an account. Wishlist requests use the signed-in identity; login/logout notifications clear the previous view across tabs, and stale responses are discarded.

## Before presenting the project

Run the checks above, then use a fresh browser profile to test checkout and add/edit/delete reviews, including a conflict between two tabs. Check 375px, 768px, and 1440px widths. Keep existing browser data intact.

Remaining limitations include browser-local cart and customer orders, simulated Admin Dashboard data, basic checkout-field validation, external browser tooling without an integrated CI browser/visual test suite, and no application-level auth rate limiting. The pink/beige interface deliberately uses a light color scheme so form text stays readable when the operating system prefers dark mode.

See [Phase 1 stabilization QA](docs/archive/phases/phase1-stabilization-qa.md) for the Navbar investigation, Git protection notes, and repeatable Mac browser checks.

## Deployment and verification

The [schema/security comparison](docs/security-schema-verification.md) records the completed supplied-evidence review and remaining limitations. [Browser verification](docs/final-e2e-testing-report.md#current-completion-matrix) distinguishes isolated tests from live read-only evidence and unverified live writes. The [archived deployment preparation](docs/archive/release/final-deployment-readiness.md) preserves the earlier plan. App deployment and migration-history reconciliation are separate; do not replay migrations to reconcile history.

## Production release

The deployed website is [seoulglow-mu.vercel.app](https://seoulglow-mu.vercel.app). See [production release and smoke results](docs/production-release-report.md) for verified behavior, deployment configuration and remaining limitations.
