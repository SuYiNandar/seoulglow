# SeoulGlow presentation guide

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Use this guide to explain the implementation in VS Code and demonstrate the actual persistence boundaries. The storefront catalog now comes from Supabase. The user reports that the image migration is applied and basic live CRUD/uploads are verified. Before demonstrating the remaining image operations, complete the rehearsal in [the current readiness audit](../audits/final-readiness-audit.md); do not replay migration instructions from the historical audit. For a deeper code walkthrough, see [the professor guide](code-explanation-for-professor.md); for the historical refactor summary, see [the final A–H report](../audits/refactor-final-report.md). Current validation is recorded in the readiness audit.

## F Professor Q&A preparation

### A short opening explanation

“SeoulGlow is a Korean beauty e-commerce academic demo built with Next.js, React, TypeScript, Tailwind and Supabase. Supabase supplies product data and authentication. Admin product saves use an API and a PostgreSQL transaction, with images stored in Supabase Storage. Cart, wishlist, customer reviews and demo orders are saved locally in the browser. There is no real payment processing.”

Attribute basic live admin CRUD/uploads to the user’s completed verification; do not claim the remaining image-operation/browser rehearsal has passed. The other admin sections remain separate fictional data.

### How the storefront request works

```mermaid
flowchart TD
    Shop[Shop Client Component] -->|GET /api/products| API[Public route handler]
    Details[Product details Server Component] --> Query[readActiveProducts]
    API --> Query
    Query -->|Anonymous read and active filter| DB[(Supabase PostgreSQL and RLS)]
    DB --> Map[Public fields and satang conversion]
    Map --> Card[ProductCard props]
    Card --> Cart[Browser cart]
    Cart --> Check[Fresh catalog check at demo checkout]
    Check --> Orders[Browser order history]
```

### Files to open in VS Code

| File | What to explain |
| --- | --- |
| `app/shop/page.tsx` | Search and sort use component state. Category comes from the URL. Filtering passes each matching product to `ProductCard`. |
| `components/ProductCard.tsx` | Destructuring extracts fields from props. `Link` opens the detail route. Image fallback handles failed photos. The wishlist button has a descriptive accessible name. |
| `lib/catalog/server.ts` | `server-only` prevents a client import. `connection()` places reads at request time. `.select(...)` restricts returned fields, `.eq('status', 'active')` restricts rows, and `.order(...)` controls ordering. |
| `lib/catalog/products.ts` | The mapping converts database naming to UI naming, sorts images, and divides integer satang by 100. `cartCatalogIssue` compares saved snapshots to current products. |
| `lib/catalog/use-catalog.ts` | State stores products/loading/error. The effect subscribes to focus and save events; cleanup removes listeners. Concurrent loads share one pending request, not a persistent offline cache. |
| `app/products/[id]/page.tsx` | `params` is a Promise in this Next.js version. The outer shell renders synchronously; the Suspense child awaits params and live data. `notFound()` prevents purchase controls for unavailable products. |
| `context/CartContext.tsx` | Context gives Navbar/cart/details a common set of actions. Adding checks current database values. Quantity updates modify the latest stored snapshot. |
| `lib/browser-store.ts` | Reads validate data without rewriting it. Writes run under a Web Lock when supported. Failed validation/storage leaves the original saved data intact. |
| `app/checkout/page.tsx` | Validate fields, acquire checkout coordination, read the latest cart, fetch current catalog, compare, save local order, then clear only the unchanged cart. |
| `lib/auth/dal.ts` | `getUser()` verifies identity; `profiles.role` establishes permission. Page redirects and API error responses are separate ways to enforce authorization. |
| `app/api/admin/products/route.ts` | A thin route: GET, POST and PATCH delegate to `lib/product-images/admin-api.ts`. The server helper lists products, creates/edits with images, or retires using the expected version. Every method checks admin authorization. |
| `lib/product-images/admin-api.ts` | The admin product handler logic: environment check, role check, origin check, image upload, RPC call, retry key, cleanup and retirement conflict handling. |
| `lib/product-images/admin-request.ts` | Bounds complete multipart input to 4 MiB, parses the product payload, validates image references and prepares sanitized image entries. |
| `lib/product-images/server.ts` | Sharp decodes a file, checks dimensions/format and re-encodes WebP. The original file extension alone is not trusted. |
| `supabase/migrations/20261119000100_product_image_management.sql` | Product row locks prevent conflicting edits; the RPC saves fields and image metadata in one transaction; RLS remains enforced. |

### Important concepts in simple English

**React component:** A function that returns the interface for one part of the page. `ProductCard` makes the same card structure reusable for many products.

**Props:** Inputs passed from a parent to a child. `<ProductCard product={product} />` passes a product object; the card does not decide which products belong in the collection.

**useState:** Remembers a value between renders. Shop search text and sort choice are examples. Calling a setter requests a render with the new value.

**useEffect:** Synchronizes a component with an external system after rendering. The catalog hook fetches data and listens for window focus. Cleanup avoids leaving event listeners behind after navigation. It is not required for every derived value; the shop can calculate filtered products directly while rendering.

**useRef:** Stores a value without triggering a render. The checkout `placing` ref blocks a duplicate click immediately; `isPlacing` state displays the busy interface.

**useSyncExternalStore:** Connects React to a store outside React, here localStorage. It provides consistent snapshots and a server loading snapshot, so browser-only data is not read while rendering on the server.

**Server versus Client Components:** Server Components can access server-only modules and return rendered content. Client Components use hooks and event handlers for interaction. “Client” does not mean server-side authorization can be skipped; API routes still enforce permissions.

**API route:** A server function reached over HTTP. `app/api/products/route.ts` becomes `/api/products`. It returns JSON or an appropriate failure status, not a page component.

**GET, POST and PATCH:** GET reads data. This project's admin POST handles both creation and editing because it sends fields and files together as multipart FormData. PATCH changes an existing product to retired. The API does not permanently delete products.

**CRUD:** Create, Read, Update and Delete. Product deletion is implemented as retirement, a soft removal from sale that preserves identity, images and historical references. Reviews also demonstrate CRUD, but their current persistence is localStorage.

**Supabase query:** `.from('products')` chooses the table; `.select(...)` chooses columns; `.eq(...)` filters rows. `data` contains results and `error` indicates failure. An empty successful query and a failed query must lead to different interface states.

**Authentication versus authorization:** Authentication answers who signed in. Authorization checks whether that identity may perform an action. SeoulGlow checks the profile role on the server and uses RLS in the database as another enforcement layer.

**Database relationships:** A profile uses the auth user's UUID. A product has many product images and reviews. A user has one cart; that cart has many items referencing products. Wishlist rows connect users to products. An order has many order items; the items preserve product identity and price snapshots. The schema defines these relationships even where the current customer UI is still local-only.

**Integer money:** The database stores 59,000 satang for ฿590. UI mapping divides by 100. Totals multiply rounded integer satang by quantities and divide once, reducing floating-point rounding problems.

**Image upload:** The browser previews a selected file, but a preview is not persistence. The server authenticates the admin, validates and re-encodes the file, uploads a uniquely named WebP to private Storage, and invokes the SQL RPC to link ordered image rows to the product. Public image reads go through the image proxy and active-product policies.

**Optimistic concurrency:** The editor submits the version it originally loaded. If another editor saved first, that version no longer matches. The API/RPC rejects the stale save with a conflict instead of overwriting newer work.

**Creation retry key:** A UUID identifies one creation attempt. Repeating that attempt can return the earlier saved product instead of creating another copy after a lost response.

### Likely questions and short answers

| Question | Answer |
| --- | --- |
| Why did you stop importing the product array in the shop? | A compiled array cannot reflect admin database edits. The live query makes Supabase the public catalog source of truth. |
| Can a new product appear without redeployment? | Yes. The query runs at request time and client collections re-fetch. New detail IDs are not limited to a build-time ID list. |
| Can a logged-in admin see retired products in the public shop? | The public reader deliberately uses anonymous access and an active-only filter, even if the browser has an admin session. |
| What happens if Supabase is down? | The shop shows an error/retry state. Checkout stops and saved browser data stays intact. There is no silent demo-catalog fallback. |
| Why is the anon key present in the browser? | It is the public application key, not a service-role secret. RLS and user authentication control access. A service-role key is not used in this app. |
| Can changing localStorage grant admin access? | No. The server verifies the Supabase user and reads the profile role. Local demo state is not an authorization source. |
| Are orders stored in PostgreSQL? | Not in the current customer checkout. They are explicitly labeled browser-only demo orders. The database order tables exist but are not wired to this flow. |
| Will an order appear in the admin table? | No. The admin orders section uses isolated fictional records. This is a known integration limit. |
| Can the customer buy a retired item from an old cart? | Demo checkout fetches the current active collection and rejects missing IDs. The saved item remains visible and removable. |
| What if the price changed? | Checkout stops. The cart shows current details and asks the customer to accept them before proceeding. |
| Why save the order before clearing the cart? | If saving fails, the cart must remain. If clearing fails after saving, the UI shows confirmation plus a warning, preventing an immediate duplicate submission. |
| Is local checkout one database transaction? | No. Web Locks coordinate browser actions, but a crash between order saving and cart clearing can leave both. Real checkout would require server-side transactions and durable idempotency. |
| Why use an SQL function for products and images? | It commits the fields and complete image list together. A failed transaction does not expose a partially updated gallery. |
| Why not permanently delete products? | Retiring preserves IDs and history, prevents broken historical references, and removes the item from public sale. |
| What is actually tested? | Type checking, lint, 179 automated tests (including 17 new image-readiness regressions), prior live public catalog/images/pages and anonymous admin denial, plus the 32-page Webpack production build and desktop shop styling. Automated admin writes are mocked; basic live writes/uploads were reported by the user, while migration history reconciliation and full responsive/authenticated browser rehearsal remain outstanding. Default Turbopack still has the documented worker port EPERM limitation. |
| What would you implement next? | Server-side authenticated order creation and account-linked carts/wishlists/reviews, then connect admin order views to those same records. Keep payment explicitly simulated for this project. |

## Demonstration sequence

1. Explain the brand and academic-demo scope. Show the homepage and live shop.
2. Search a brand, select a category, and sort prices in both directions.
3. Open a product, use the gallery, show its description and price, and add it to the wishlist/cart.
4. Change quantity, show totals, and submit an invalid checkout form to demonstrate validation. Use fictional details for the successful demo order.
5. Open order history. State that it persists in this browser and is not an admin database order.
6. After the remaining live rehearsal passes, sign in as admin and create one clearly labeled disposable product. Refresh the customer shop to show it, edit it, verify a price-change block, then retire it with confirmation.
7. Explain that retirement preserves the row and that old carts keep an unavailable item until the user removes it.
8. Finish by opening the catalog query, admin authorization helper, product route and SQL RPC in VS Code. Explain the statements using the table above.

Use a fresh browser profile for rehearsal. Do not erase existing cart/order/review data or edit seeded products to manufacture a clean demonstration.
