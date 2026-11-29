# SeoulGlow code explanation for the professor

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

This guide explains how the refactored project is organized and how to walk through it in VS Code. It is written for a student presentation: start with the user flow, then open the file that owns each step.

For verification results and remaining limitations, see [refactor-final-report.md](../audits/refactor-final-report.md). For the short demonstration sequence, see [presentation-guide.md](presentation-guide.md).

## 1. One-minute overview

SeoulGlow is a Korean beauty e-commerce academic demo built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, and Supabase.

- The public product catalog reads active products from Supabase.
- Supabase Auth provides cookie-based login, registration, recovery, and session refresh.
- Admin product/image writes use server API routes, server-side role checks, image validation, Supabase Storage, and a PostgreSQL transaction.
- Cart, wishlist, customer orders, and customer reviews are saved in the browser for the demo.
- The admin dashboard, order table, customer table, and review moderation table use separate fictional in-memory data.
- Checkout is simulated. No money is charged and no real order is sent to a payment provider.

The refactor did not change the visual design or the feature set. It split large files into smaller modules with clear responsibilities and kept the original tests passing.

## 2. How to run and verify

```bash
cd ./seoulglow
npm ci
cp -n .env.example .env.local
npx supabase start
npm run dev
```

For a production check:

```bash
npm run typecheck
npm run lint
npm test
npm run build -- --webpack
```

`npm test` currently runs 179 tests (the original 162 plus 17 image-readiness regressions). The build generates 32 pages. Use the Webpack build because the default Turbopack worker has an environment-specific permission problem in this workspace.

Do not apply the image-management migration or change remote data during the presentation unless the instructor explicitly asks and approves it.

## 3. The mental model

Every feature follows the same direction:

```text
Page or component
  -> hook or controller
    -> pure helper
      -> browser storage, API route, or Supabase query
```

Examples:

| Feature | Page or component | Controller or hook | Pure helper | Persistence |
| --- | --- | --- | --- | --- |
| Shop catalog | `app/shop/page.tsx`, `components/shop/ShopContent.tsx` | `lib/catalog/use-catalog.ts` | `lib/catalog/shop-filters.ts`, `lib/catalog/products.ts` | `GET /api/products`, Supabase |
| Product details | `app/products/[id]/page.tsx`, `components/product-details/ProductDetails.tsx` | server component | `lib/catalog/products.ts` | Supabase |
| Cart | `app/cart/page.tsx`, `context/CartContext.tsx` | `lib/cart/use-cart-controller.ts` | `lib/cart/cart-view.ts`, `lib/cart-totals.ts` | `localStorage` |
| Wishlist | `app/wishlist/page.tsx`, `context/WishlistContext.tsx` | `lib/wishlist/use-wishlist-controller.ts` | `lib/wishlist/wishlist-view.ts` | `localStorage` |
| Checkout | `app/checkout/page.tsx` | `lib/demo-checkout.ts` | `lib/checkout/fields.ts`, `lib/checkout/order.ts` | `localStorage` |
| Reviews | `components/ProductReviews.tsx` | `lib/stores/review-store.ts` | `lib/reviews/review-state.ts` | `localStorage` |
| Login | `app/login/page.tsx`, `app/login/login-form.tsx` | `lib/auth/use-session-user.ts` | `lib/auth/login-errors.ts`, `lib/auth/validation.ts` | `POST /api/auth/login` |
| Admin products | `components/admin/AdminProducts.tsx` | component state | `components/admin/products/*`, `lib/admin-demo/products.ts` | Supabase or demo API |
| Admin orders/customers/reviews | admin page components | `context/AdminDemoContext.tsx` | `lib/admin-demo/*` | in-memory demo |

## 4. Folder map

```text
app/
  page.tsx                         homepage
  shop/                            live catalog and filters
  products/[id]/                   live product details, error, not-found
  cart/ wishlist/ checkout/        browser-local shopping flow
  orders/                          browser-local order history
  login/ register/                 Supabase Auth pages
  forgot-password/ reset-password/
  auth/                            callback and confirmation routes
  admin/                           protected admin pages
  api/                             auth, catalog, image, and admin endpoints

components/
  home/ shop/ product-details/     storefront sections
  cart/ checkout/ orders/ wishlist/ plain markup renderers
  auth/                            shared auth form UI
  admin/                           admin shell and page components
  admin/products/                  product form, catalog, filters, counts
  admin/orders/                    order dialog, catalog, filters
  admin/customers/                 customer dialog, catalog, filters
  admin/reviews/                   rating, dialog, catalog, filters
  admin/dashboard/                 dashboard cards

context/
  CartContext.tsx                  cart provider
  WishlistContext.tsx              wishlist provider
  AdminDemoContext.tsx             isolated admin demo state

data/
  products.ts                      product types and placeholder
  admin-demo/                      fictional admin records

lib/
  catalog/                         query, mapping, client hook, filters
  product-images/                  validation, upload, public image map, admin API
  auth/                            guards, redirects, validation, request parsing
  storage/validation/              storage record validators
  stores/                          localStorage stores and React subscription hook
  cart/ checkout/ wishlist/        flow controllers and view models
  reviews/                         review conflict and editing helpers
  admin-demo/                      demo types, labels, filters, metrics

tests/                             Node test runner regression suites
supabase/migrations/               schema, RLS, and image-management SQL
```

The original facade files still exist where tests or old imports expect them. For example, `lib/stored-data.ts` re-exports the split validation modules, and `lib/stores.ts` re-exports the split stores. This keeps public paths stable while the implementation becomes easier to read.

## 5. Walkthrough 1: the live shop

Open:

1. `app/shop/page.tsx`
2. `components/shop/ShopContent.tsx`
3. `lib/catalog/use-catalog.ts`
4. `lib/catalog/shop-filters.ts`
5. `lib/catalog/client.ts`
6. `app/api/products/route.ts`
7. `lib/catalog/server.ts`
8. `lib/catalog/products.ts`

What happens:

1. The shop page renders `ShopContent`.
2. `useCatalog` loads the public catalog on mount. It also refreshes on window focus and after a product save.
3. The browser calls `GET /api/products` with `cache: 'no-store'`.
4. The route calls `readActiveProducts`.
5. `readActiveProducts` uses `publicImageClient`, selects explicit public fields, filters `status = 'active'`, and orders the rows.
6. `toCatalogProduct` converts database names to UI names, divides integer satang by 100, and sorts images.
7. `ShopContent` filters by search and category, sorts by price, and passes each product to `ProductCard`.

Why this matters:

- The public catalog cannot show draft or retired products.
- The public query does not select admin-only columns.
- A new active product can appear without rebuilding the application.
- A database failure shows an error and retry state, not a silent fixture fallback.

## 6. Walkthrough 2: product details and gallery

Open:

1. `app/products/[id]/page.tsx`
2. `components/product-details/ProductDetails.tsx`
3. `components/ProductGallery.tsx`
4. `lib/product-gallery.ts`
5. `components/ProductReviews.tsx`

What happens:

1. `params` is a Promise in this Next.js version.
2. The page renders a stable shell immediately and streams the product content below Suspense.
3. The suspended child awaits the ID and reads the live product.
4. Missing or retired IDs call `notFound()`.
5. `ProductDetails` passes the product to the gallery and purchase controls.
6. `ProductGallery` keeps the first image as primary and shows extra images as thumbnails.
7. Arrow keys, Home, and End change the selected image and move focus.
8. Reviews are stored in the browser for the demo.

The product page order is tested: heading, rating directly below it, reviews, then related products inside the expected container.

## 7. Walkthrough 3: cart and wishlist

Open:

1. `context/CartContext.tsx`
2. `lib/cart/use-cart-controller.ts`
3. `lib/cart/cart-view.ts`
4. `lib/cart-totals.ts`
5. `lib/stores/cart-store.ts`
6. `lib/browser-store.ts`
7. `context/WishlistContext.tsx`
8. `lib/wishlist/use-wishlist-controller.ts`

What happens:

1. The provider exposes the current cart and actions to the navbar, product page, cart page, and checkout.
2. The controller validates additions against the current live catalog.
3. The cart store reads and writes `localStorage`.
4. Writes use a Web Lock when the browser supports it, preventing two tabs from overwriting each other.
5. Invalid or corrupt saved data is not silently rewritten.
6. Quantity updates use the latest stored cart so queued clicks do not lose an increment.
7. Totals use integer satang arithmetic to avoid floating-point errors.

Why local storage:

The project is an academic demo. Cart and wishlist data are intentionally browser-only. Changing `localStorage` cannot grant admin access because authorization is checked on the server.

## 8. Walkthrough 4: checkout and order history

Open:

1. `app/checkout/page.tsx`
2. `lib/demo-checkout.ts`
3. `lib/checkout/fields.ts`
4. `lib/checkout/order.ts`
5. `lib/stores/orders-store.ts`
6. `app/orders/page.tsx`
7. `components/orders/OrderCardMarkup.tsx`

What happens:

1. The form validates names, email, phone, address, and postal code.
2. Invalid fields receive linked error messages and the first invalid field receives focus.
3. Checkout acquires a lock so the same cart cannot be ordered twice by overlapping tabs.
4. It re-reads the latest cart inside the lock.
5. It fetches the current catalog and rejects retired products or changed prices.
6. It saves the order before clearing the cart.
7. If saving fails, the cart stays intact.
8. If clearing fails after saving, the confirmation remains visible with a warning.
9. Items added while the order is saving are preserved.

This is not a real transaction. A browser crash between order saving and cart clearing can leave both. A production system would need server-side orders, payment, and durable idempotency.

## 9. Walkthrough 5: authentication and roles

Open:

1. `app/login/page.tsx`
2. `app/login/login-form.tsx`
3. `app/api/auth/login/route.ts`
4. `lib/auth/api-request.ts`
5. `lib/auth/login-errors.ts`
6. `lib/auth/validation.ts`
7. `lib/auth/dal.ts`
8. `lib/auth/guards.ts`
9. `lib/supabase/server.ts`
10. `proxy.ts`

What happens:

1. The login form sends JSON to `POST /api/auth/login`.
2. The route rejects cross-origin and missing-Origin requests.
3. It normalizes the email, keeps the password intact, and ignores any client-supplied role.
4. Supabase Auth verifies the credentials.
5. The server reads `public.profiles.role` to decide whether the user is an admin.
6. Safe redirects stay inside the site.
7. Admin pages and admin API routes independently call `requireAdminApi`.
8. The proxy refreshes expiring Supabase cookies, but it is not the authorization decision.

Authentication means “who are you?” Authorization means “may you do this?” SeoulGlow checks both on the server and relies on RLS in the database as another layer.

## 10. Walkthrough 6: admin products and images

Open:

1. `app/admin/products/page.tsx`
2. `components/admin/AdminProducts.tsx`
3. `components/admin/products/ProductForm.tsx`
4. `components/admin/products/ProductCatalog.tsx`
5. `components/admin/products/ProductFilters.tsx`
6. `components/admin/products/ProductCounts.tsx`
7. `components/admin/ProductImagePicker.tsx`
8. `app/api/admin/products/route.ts`
9. `lib/product-images/admin-api.ts`
10. `lib/product-images/admin-request.ts`
11. `lib/product-images/server.ts`
12. `lib/product-images/management.ts`
13. `supabase/migrations/20261119000100_product_image_management.sql`

What happens:

1. The admin page loads live products.
2. Loading and failure states disable creation so sample data is never mistaken for live data.
3. The form validates product fields before sending.
4. The image picker previews files, enforces the five-image limit, and supports primary, replace, and remove.
5. The browser sends multipart FormData to `POST /api/admin/products`.
6. The route checks configuration, admin authorization, and request origin before reading the upload.
7. `lib/product-images/admin-request.ts` bounds the complete request to 4 MiB, parses the payload, and validates image references.
8. `lib/product-images/server.ts` decodes the image, checks type, dimensions, size, and animation, then re-encodes a clean WebP.
9. The API uploads images under a safe unique path in private Storage.
10. The SQL RPC saves the product fields and ordered image list in one transaction.
11. A stale editor version returns a conflict instead of overwriting newer work.
12. A creation key makes a retry return the earlier product instead of creating a duplicate.
13. PATCH retires a product instead of deleting it. Retirement preserves identity and images and removes the product from public sale.

The user reports the image-management migration is applied and basic live admin create/read/price changes and uploads have passed. The [current readiness audit](../audits/final-readiness-audit.md) distinguishes those reported results from remaining image-operation/browser checks; migration history still needs read-only reconciliation evidence.

## 11. Walkthrough 7: other admin sections

Open:

1. `context/AdminDemoContext.tsx`
2. `lib/admin-demo/products.ts`
3. `lib/admin-demo/orders.ts`
4. `lib/admin-demo/customers.ts`
5. `lib/admin-demo/reviews.ts`
6. `lib/admin-demo/metrics.ts`
7. `components/admin/AdminOrders.tsx`
8. `components/admin/AdminCustomers.tsx`
9. `components/admin/AdminReviews.tsx`
10. `components/admin/AdminDashboard.tsx`

These sections are isolated simulations:

- The dashboard metrics come from fictional records.
- Admin orders are not customer orders.
- Admin customers are fictional.
- Admin review moderation is separate from customer browser reviews.
- Data resets when the page reloads.

The admin demo source scan ensures these files do not import customer storage, Supabase clients, or network calls. This prevents the demonstration from accidentally claiming persistence that does not exist.

## 12. Walkthrough 8: API routes and errors

Open:

1. `app/api/admin/products/route.ts`
2. `lib/product-images/admin-api.ts`
3. `lib/product-images/admin-request.ts`
4. `app/api/product-images/route.ts`
5. `app/api/product-images/file/[...path]/route.ts`
6. `app/api/auth/*/route.ts`
7. `app/products/[id]/error.tsx`
8. `app/products/[id]/not-found.tsx`
9. `app/admin/error.tsx`

The admin product route is now a thin adapter:

```ts
export async function GET() {
  return getAdminProductsResponse();
}

export async function POST(request: Request) {
  return saveAdminProductResponse(request);
}

export async function PATCH(request: Request) {
  return retireAdminProductResponse(request);
}
```

The real logic lives in `lib/product-images/admin-api.ts`. Request parsing and image-entry preparation live in `admin-request.ts`.

Error handling follows the Next.js convention:

- Client error boundaries receive `error` and `retry`.
- The product page logs the error and offers “Try again” and “Back to shop.”
- The admin error keeps the user inside the demo workspace.
- A missing product uses `notFound()` and the friendly not-found page.

## 13. Before and after: why the refactor helps

| Before | After |
| --- | --- |
| `AdminProducts.tsx` mixed loading, forms, filters, cards, counts, dialogs, and retirement. | Page component, form component, plain catalog/filter/count helpers, and a small route adapter. |
| `AdminOrders.tsx` mixed table, dialog, filters, and state transitions. | `AdminOrders` page component plus `orders/` dialog, catalog, and filters. |
| `AdminCustomers.tsx` mixed customer table, filters, dialog, and initials. | `AdminCustomers` plus `customers/` modules. |
| `AdminReviews.tsx` mixed rating stars, filters, table, and moderation dialog. | `AdminReviews` plus `reviews/` modules. |
| `AdminDashboard.tsx` contained every dashboard card. | One page component plus one file per card. |
| `app/api/admin/products/route.ts` was 145 dense lines. | 17-line route plus focused server helpers. |
| Product error used the older `reset` prop. | Uses the documented `retry` prop and consistent error UI. |
| Public image mapping was inline in a route. | `readPublicImageMap` in `lib/product-images/public.ts`. |

The tests are the safety net. They were not weakened or rewritten to match the new files. When a split would have changed the tested component tree, the refactor kept a plain render function instead of hiding markup inside a custom component.

## 14. Key React and Next.js ideas in simple English

**Component:** A function that returns part of the interface. `ProductCard` is reused for every product.

**Props:** Inputs from a parent. The parent decides which product to show; the card decides how to show it.

**State:** Data that changes while the page is open. Search text, filter choice, and form values are state.

**Effect:** Code that synchronizes with an external system after rendering. Fetching the catalog and subscribing to window focus are effects.

**Context:** A way to share cart or wishlist actions without passing props through every level.

**Hook:** A reusable function that uses React features. `useCatalog`, `useCartController`, and `useWishlistController` keep page components small.

**Server Component:** Renders on the server and can use server-only modules. The product details page uses this for the live query.

**Client Component:** Uses hooks and event handlers. The shop, cart, forms, and gallery are client components.

**API route:** A server function reached over HTTP. `app/api/products/route.ts` becomes `/api/products`.

**GET, POST, PATCH:** GET reads, POST creates or updates, PATCH changes state. Admin product deletion is a PATCH to “retired,” not a permanent delete.

**CRUD:** Create, read, update, delete. Reviews demonstrate full CRUD locally; products use soft deletion.

**SQL query:** `.from('products')` chooses the table, `.select(...)` chooses columns, `.eq(...)` filters rows.

**RLS:** Row Level Security lets the database enforce who may read or write each row, even if the client is modified.

**Transaction:** A group of database changes that succeed or fail together. The product RPC saves fields and images as one unit.

**Optimistic concurrency:** The editor sends the version it loaded. If another editor saved first, the version no longer matches and the save is rejected.

**Idempotency key:** A creation key lets a retry return the earlier result instead of creating a duplicate.

**Integer money:** The database stores satang. The UI divides by 100. Totals use integer arithmetic to avoid floating-point drift.

## 15. Likely professor questions

| Question | Short answer |
| --- | --- |
| Why did you split the files? | To give each file one responsibility, make the code easier to study, and reduce the chance of changing unrelated behavior. |
| How did you know the refactor was safe? | The refactor preserved all 162 tests. The current suite has 179 passing tests after image-readiness regressions, plus typecheck, lint, and a 32-page Webpack production build. |
| Did you change the tests? | No. The refactor preserved tested DOM structure and module paths. |
| Why keep plain render functions in admin tables? | The test harness expands only children/action props. A custom component would hide tested markup, so plain functions preserve the tree while still separating code. |
| Where does the shop get products? | `GET /api/products` calls the server-only active-product query. Supabase is the public catalog source of truth. |
| Can a new product appear without redeploying? | Yes. The query runs at request time, and client collections refresh on focus or save. |
| What happens if Supabase is down? | The shop shows an error and retry state. Checkout stops. Saved browser data stays intact. |
| Why is the anon key in the browser? | It is the public application key, not the service-role secret. RLS and server checks enforce access. |
| Can localStorage make someone an admin? | No. The server verifies the Supabase user and the profile role. |
| Are customer orders in PostgreSQL? | No. They are browser-local demo orders. Admin orders are a separate simulation. |
| Why use a SQL function for product images? | It commits the fields and complete ordered image list together, so a failed save does not expose a partial gallery. |
| Why not delete products? | Retirement preserves IDs, images, and history and removes the product from public sale. |
| How do you prevent two admins overwriting each other? | The expected image version is checked in the API and the SQL RPC. A stale save gets a conflict. |
| How do you prevent duplicate product creation after a lost response? | The creation key is stored with the product. A retry with the same key returns the earlier product. |
| What is still incomplete? | Migration history reconciliation, remaining authenticated image-operation checks, full browser accessibility testing, and real server-side orders/payment. |
| What would you build next? | Account-linked carts, wishlists, reviews, and orders in PostgreSQL; connect the admin order view to those records; add browser tests and rate limiting. |

## 16. Suggested presentation flow

1. Show the homepage and explain the brand and academic scope.
2. Open the shop and demonstrate search, category, and price sorting.
3. Open a product, use the gallery, and add it to the wishlist and cart.
4. Show cart totals, checkout validation, and a fictional successful order.
5. Open order history and state clearly that it is browser-local.
6. Open `app/shop/page.tsx`, `lib/catalog/server.ts`, and `app/api/products/route.ts` to explain the live catalog.
7. Open `context/CartContext.tsx` and `lib/demo-checkout.ts` to explain local state and coordination.
8. Open `lib/auth/dal.ts` and `app/api/admin/products/route.ts` to explain server authorization and thin routes.
9. Open `lib/product-images/admin-api.ts` and the migration to explain image validation, transactions, and concurrency.
10. Open the admin demo sections and state that they are fictional simulations.
11. Finish with the refactor table and the verification results.
12. Rehearse image operations and authentication before demonstrating live admin saves. Do not reapply the already-installed migration based on older reports.

## 17. Honest limitations

- The user reports the image migration is installed; exact applied SQL and migration history still need read-only reconciliation.
- Local automated writes use mocks. Basic live admin writes/uploads were reported by the user; remaining authenticated browser checks are pending.
- The default Turbopack build has an environment-specific worker permission issue; use `--webpack`.
- Full responsive, keyboard, screen-reader, and authenticated browser testing is still outstanding.
- Cart, wishlist, orders, and reviews are browser-local and not account-linked.
- Admin dashboard/orders/customers/reviews are simulations and reset on reload.
- There is no real payment or server-side order transaction.
- No automated browser test suite or database pagination is included.

Being explicit about these limits is part of the project’s design. The code and documentation should not claim that simulated features are database-backed.
