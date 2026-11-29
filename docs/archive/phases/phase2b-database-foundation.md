# Phase 2B — Database Foundation

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

Status: prepared but not applied to any Supabase project.

This phase adds database files, security policies, seed data, documentation, and static file tests. It does not add authentication pages, checkout, an admin dashboard, database clients, or any UI changes.

## Scope boundaries

- Existing UI, localStorage keys, product images, and shopping behavior are unchanged.
- Legacy localStorage reviews stay browser-local. They are not published as anonymous database reviews.
- Legacy demo orders are imports for display only and must never count as genuine sales.
- No remote Supabase project has been linked or modified.
- No secret key is committed or placed in browser code.

## Files

| File | Purpose |
|---|---|
| `supabase/migrations/20261114000100_initial_schema.sql` | Tables, constraints, indexes, generated columns, and product ID sequence |
| `supabase/migrations/20261114000200_auth_profiles_and_rls.sql` | Auth-profile triggers, admin helper, grants, RLS policies, review-author trigger |
| `supabase/seed.sql` | Idempotent active and retired product seed |
| `supabase/config.toml` | Supabase CLI project ID and seed path; no secrets |
| `.env.example` | Browser-safe environment variable names and placeholders |
| `tests/phase2b.test.mjs` | Static schema, seed, and security assumptions |

## Data model

### Conventions

- Money is stored as integer satang: `1 THB = 100 satang`.
- Product IDs are permanent identities. IDs 1–7 and 101–107 are never reused.
- Products are retired, not deleted.
- Orders and order items are immutable snapshots.
- Reviews require an authenticated profile and are unique per product per customer.
- Legacy reviews remain local until a separately approved migration.

### Tables

#### `profiles`

One row per Supabase Auth user.

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` | No | PK; FK to `auth.users(id)`; cascade on auth-user deletion |
| `email` | `text` | No | Unique, lower-case, 3–254 characters |
| `display_name` | `text` | No | 1–80 characters |
| `role` | `text` | No | `customer` or `admin`; default `customer` |
| `created_at` | `timestamptz` | No | Default `now()` |
| `updated_at` | `timestamptz` | No | Default `now()` |

#### `products`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `integer` | No | PK; identity; sequence restarts at 108 |
| `name` | `text` | No | 1–200 characters |
| `card_name` | `text` | Yes | Optional card heading; 1–80 when present |
| `brand` | `text` | No | 1–80 characters |
| `category` | `text` | No | 1–60 characters |
| `description` | `text` | No | 1–2,000 characters |
| `price_satang` | `bigint` | No | `>= 0`; integer satang |
| `status` | `text` | No | `draft`, `active`, or `retired`; default `draft` |
| `featured_rank` | `integer` | Yes | Positive; unique when set |
| `created_at` | `timestamptz` | No | Default `now()` |
| `updated_at` | `timestamptz` | No | Default `now()` |

#### `product_images`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `bigint` | No | PK; identity |
| `product_id` | `integer` | No | FK; cascade delete |
| `url` | `text` | No | 1–2,048 characters |
| `alt_text` | `text` | Yes | 1–200 characters when present |
| `sort_order` | `integer` | No | `>= 0`; default 0; lowest is the main image |
| `created_at` | `timestamptz` | No | Default `now()` |

Unique: `(product_id, sort_order)`.

#### `carts`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` | No | PK; default `gen_random_uuid()` |
| `user_id` | `uuid` | No | FK; unique; one cart per profile; cascade |
| `created_at` | `timestamptz` | No | Default `now()` |
| `updated_at` | `timestamptz` | No | Default `now()` |

#### `cart_items`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `bigint` | No | PK; identity |
| `cart_id` | `uuid` | No | FK; cascade |
| `product_id` | `integer` | No | FK; restrict product deletion |
| `quantity` | `integer` | No | 1–99 |
| `created_at` | `timestamptz` | No | Default `now()` |
| `updated_at` | `timestamptz` | No | Default `now()` |

Unique: `(cart_id, product_id)`. No price or name is stored; reads use the current product row. Checkout still rejects retired products.

#### `wishlist_items`

| Column | Type | Null | Notes |
|---|---|---|---|
| `user_id` | `uuid` | No | PK part; FK; cascade |
| `product_id` | `integer` | No | PK part; FK; restrict |
| `created_at` | `timestamptz` | No | Default `now()` |

Composite PK `(user_id, product_id)`. Retired products can remain in an existing wishlist but cannot be newly added.

#### `orders`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` | No | PK; default `gen_random_uuid()` |
| `order_number` | `text` | No | Unique; `SG-YYYYMMDD-XXXXXXXX` |
| `user_id` | `uuid` | No | FK; restrict user deletion |
| `idempotency_key` | `uuid` | No | Unique; prevents duplicate checkout |
| `status` | `text` | No | `pending`, `confirmed`, `shipped`, `delivered`, `cancelled` |
| `source` | `text` | No | `web_demo` or `legacy_import` |
| `currency` | `char(3)` | No | `THB` |
| `subtotal_satang` | `bigint` | No | `>= 0`; server-computed |
| `shipping_satang` | `bigint` | No | `>= 0`; default 0 |
| `total_satang` | `bigint` | No | Must equal subtotal + shipping |
| `total_items` | `integer` | No | `> 0` |
| `recipient_name` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `email` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `phone` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `address_line` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `city` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `postal_code` | `text` | Yes | Required for `web_demo`; nullable for legacy |
| `created_at` | `timestamptz` | No | Default `now()`; legacy import preserves original date |
| `updated_at` | `timestamptz` | No | Default `now()` |

Both sources are demo data. A genuine-sales metric must not count either source in this academic phase. If the dashboard shows a “demo orders” total, it must label it as demo.

#### `order_items`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `bigint` | No | PK; identity |
| `order_id` | `uuid` | No | FK; cascade |
| `product_id` | `integer` | Yes | FK; set null if a product is ever removed; optional for historical data |
| `product_name` | `text` | No | Immutable snapshot |
| `unit_price_satang` | `bigint` | No | Immutable snapshot; `>= 0` |
| `quantity` | `integer` | No | `> 0`; legacy quantities are preserved |
| `line_total_satang` | `bigint` | No | Generated as `unit_price_satang * quantity` |
| `created_at` | `timestamptz` | No | Default `now()` |

Unique: `(order_id, product_id)`. PostgreSQL permits multiple null product IDs for unknown historical products.

#### `reviews`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` | No | PK; default `gen_random_uuid()` |
| `product_id` | `integer` | No | FK; restrict |
| `user_id` | `uuid` | No | FK to profile; cascade |
| `author_name` | `text` | No | Snapshot set from profile; 1–80 characters |
| `rating` | `smallint` | No | 1–5 |
| `comment` | `text` | No | 1–1,000 characters |
| `is_hidden` | `boolean` | No | Default false; admin moderation |
| `created_at` | `timestamptz` | No | Default `now()` |
| `updated_at` | `timestamptz` | No | Default `now()` |

Unique: `(product_id, user_id)`. There is no anonymous/legacy review row in this phase.

## ERD

```mermaid
erDiagram
  PROFILES {
    uuid id PK
    text email UK
    text display_name
    text role "customer | admin"
    timestamptz created_at
    timestamptz updated_at
  }

  PRODUCTS {
    integer id PK
    text name
    text card_name "nullable"
    text brand
    text category
    text description
    bigint price_satang
    text status "draft | active | retired"
    integer featured_rank "nullable, unique when set"
    timestamptz created_at
    timestamptz updated_at
  }

  PRODUCT_IMAGES {
    bigint id PK
    integer product_id FK
    text url
    text alt_text "nullable"
    integer sort_order
    timestamptz created_at
  }

  CARTS {
    uuid id PK
    uuid user_id FK "unique; one cart per user"
    timestamptz created_at
    timestamptz updated_at
  }

  CART_ITEMS {
    bigint id PK
    uuid cart_id FK
    integer product_id FK
    integer quantity
    timestamptz created_at
    timestamptz updated_at
  }

  WISHLIST_ITEMS {
    uuid user_id PK, FK
    integer product_id PK, FK
    timestamptz created_at
  }

  ORDERS {
    uuid id PK
    text order_number UK
    uuid user_id FK
    uuid idempotency_key UK
    text status
    text source "web_demo | legacy_import"
    text currency
    bigint subtotal_satang
    bigint shipping_satang
    bigint total_satang
    integer total_items
    text recipient_name "nullable for legacy"
    text email "nullable for legacy"
    text phone "nullable for legacy"
    text address_line "nullable for legacy"
    text city "nullable for legacy"
    text postal_code "nullable for legacy"
    timestamptz created_at
    timestamptz updated_at
  }

  ORDER_ITEMS {
    bigint id PK
    uuid order_id FK
    integer product_id FK "nullable"
    text product_name
    bigint unit_price_satang
    integer quantity
    bigint line_total_satang "generated"
    timestamptz created_at
  }

  REVIEWS {
    uuid id PK
    integer product_id FK
    uuid user_id FK
    text author_name
    smallint rating
    text comment
    boolean is_hidden
    timestamptz created_at
    timestamptz updated_at
  }

  PROFILES ||--o| CARTS : "owns"
  PROFILES ||--o{ WISHLIST_ITEMS : "saves"
  PROFILES ||--o{ ORDERS : "places"
  PROFILES ||--o{ REVIEWS : "writes"
  CARTS ||--o{ CART_ITEMS : "contains"
  PRODUCTS ||--o{ CART_ITEMS : "referenced by"
  PRODUCTS ||--o{ WISHLIST_ITEMS : "saved as"
  PRODUCTS ||--o{ PRODUCT_IMAGES : "has"
  PRODUCTS ||--o{ REVIEWS : "receives"
  PRODUCTS |o--o{ ORDER_ITEMS : "snapshotted from"
  ORDERS ||--|{ ORDER_ITEMS : "contains"
```

## Auth-to-profile relationship

`profiles.id` references `auth.users.id` with `ON DELETE CASCADE`.

Two triggers keep the profile data synchronized:

1. `on_auth_user_created` inserts a profile after a Supabase Auth signup.
2. `on_auth_user_email_updated` updates the mirrored email if the auth email changes.

The migration also backfills profiles for auth users that already exist when the migration runs. It uses `ON CONFLICT DO NOTHING`.

Email/password authentication is the only planned provider. A user without an email is not supported.

Orders use `ON DELETE RESTRICT` for `user_id`. Hidden or accidental auth-user deletion must not silently erase order history, so deleting an auth user that has orders will fail. A future account-deletion procedure must handle orders explicitly instead of deleting `auth.users` rows directly.

## RLS security design

RLS is enabled on every public table. Anonymous and authenticated table grants are explicitly revoked and then granted narrowly.

### Access matrix

| Table | Anonymous | Customer | Admin |
|---|---|---|---|
| `profiles` | None | Read/update own row; only `display_name` and `updated_at` are writable | Read all profiles |
| `products` | Read active only | Read active only | Read all; insert/update non-identity fields; no delete |
| `product_images` | Read images of active products | Read images of active products | Read all; insert/update/delete |
| `carts` | None | Own row only | No special access |
| `cart_items` | None | Own cart; insert/update only for active products; delete | No special access |
| `wishlist_items` | None | Own rows; insert only active products; delete | No special access |
| `orders` | None | Read own only; no direct writes | Read all; no direct writes in Phase 2B |
| `order_items` | None | Read items of own orders | Read all |
| `reviews` | Read non-hidden | Read non-hidden/own; create for active products; edit own rating/comment; delete own | Read all; delete any |

### Important rules

- `profiles.role` is not granted for update. A customer cannot promote themselves.
- The first admin is promoted by the project owner with a manual SQL statement.
- Column-level grants prevent clients from changing primary keys, `created_at`, cart/order ownership, review `author_name`/`user_id`, or `is_hidden`. Product insert/update excludes `id` and `created_at`, so an admin client cannot remap permanent product identities.
- Admin product operations are allowed by RLS, but no hard-delete grant exists.
- Checkout inserts will later run through a security-definer PostgreSQL function, not direct client inserts.
- Admin order-status changes will later use a guarded server-side function, not direct client updates.
- Review author/user fields are forced by a `BEFORE INSERT` trigger. The profile is the source of the author name.
- Review updates grant only `rating`, `comment`, and `updated_at`; ownership fields and `is_hidden` cannot be changed directly by customers.
- Admin review hiding will be added with a guarded function in the admin phase because `is_hidden` is not client-writable.
- `is_admin()` is `SECURITY DEFINER`, uses `SET search_path = ''`, and is executable only by `authenticated`.
- No policy uses `user_metadata` for roles.

### Later protected functions

Phase 2B intentionally does not implement:

- `place_order(...)`
- legacy order import
- admin order status changes
- admin review hide/unhide
- role changes beyond manual SQL

Those must be added as server-only, security-definer operations with explicit authorization and tests.

## Seed data plan

`supabase/seed.sql` is idempotent and non-destructive:

- `INSERT ... ON CONFLICT (id) DO NOTHING` for products.
- `INSERT ... ON CONFLICT (product_id, sort_order) DO NOTHING` for images.
- No `DELETE`, `TRUNCATE`, ID remapping, or price overwrite.
- Product IDs 1–7 and 101–107 remain permanent.
- The product sequence is set above the highest existing ID, with a floor of 107. The next new ID is 108 or higher.

### Retired products

The source file only preserves `id`, `name`, and `price` for retired products. Required catalog fields that do not exist in that source are filled with clearly non-commercial placeholder values:

- `brand = 'Archived'`
- `category = 'Retired'`
- description = “Retired reference product preserved for existing browser data. Not available for purchase.”

Names, IDs, prices, and `status = 'retired'` are exact. No unsupported brand claim is invented.

## Verification queries

After applying in a disposable project:

```sql
select status, count(*) from public.products group by status order by status;
-- active = 7, retired = 7

select id, name, price_satang, status
from public.products
where id in (1,2,3,4,5,6,7,101,102,103,104,105,106,107)
order by id;

select count(*) from public.product_images;
-- 7

select last_value, is_called from public.products_id_seq;
-- last_value >= 107, is_called = true; next insert must be > 107

select relname, relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and relname in (
    'profiles', 'products', 'product_images', 'carts', 'cart_items',
    'wishlist_items', 'orders', 'order_items', 'reviews'
  )
order by relname;
-- every row must show relrowsecurity = true
```

RLS behavior must still be tested with real anonymous, customer, and admin sessions before deployment. Static SQL tests cannot prove runtime policy behavior.

## Environment variables

Use `.env.example` as the template. Never commit `.env.local`.

| Variable | Exposure | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-safe | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser-safe | RLS-protected anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, commented out | Future administrative scripts; never use in client code |

No secret is needed for Phase 2B. The service-role key is not part of the app build.

## Approval before applying

Review and approve:

1. Placeholder brand/category fields for retired products.
2. No hard-delete policy for products.
3. Review hiding deferred to a later security-definer admin function.
4. Admin order-status changes deferred to a later security-definer function.
5. `profiles.email` mirrored from `auth.users` via triggers.
6. All orders, including `web_demo`, are excluded from genuine-sales metrics.
7. Applying migrations first to a disposable Supabase project before the presentation project.
