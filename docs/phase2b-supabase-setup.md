# Phase 2B — Supabase Setup

> Historical setup instructions. The project has since been installed and deployed; the statements below describe the original preparation milestone. This path is retained because automated tests read it. Do not reapply migrations, seed data, or bootstrap roles. See the [documentation index](README.md) and [schema/security comparison](security-schema-verification.md).

Do not run these steps until the migration files are approved. They have not been applied to any project.

## 1. Create the Supabase project

1. Sign in to <https://supabase.com/dashboard>.
2. Create a new project:
   - Name: `seoulglow`
   - Region: Singapore or the closest available region
   - Database password: generate a strong password and store it in a password manager
3. Wait until the database is ready.
4. Keep the email provider enabled for the later auth phase, but do not add social providers or anonymous sign-ins in this phase.

Do not paste database passwords, service-role keys, access tokens, or connection strings into chat or repository files.

## 2. Copy safe browser values

In the Supabase Dashboard, open **Project Settings → API**:

- Copy the **Project URL**.
- Copy the **anon public key**.

Create the local environment file:

```bash
cp .env.example .env.local
```

Fill in:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
```

The anon key is browser-safe only because RLS is enabled. Do not use the service-role key in the app or in any `NEXT_PUBLIC_*` variable. `.env.local` is git-ignored; `.env.example` contains placeholders only.

## 3. Apply the migrations

Use one of the two methods below. Use a disposable Supabase project for the first attempt.

### Option A — Supabase CLI

The repository contains `supabase/config.toml` with no secrets.

```bash
npx supabase@latest login
npx supabase@latest link --project-ref <project-ref>
npx supabase@latest db push --dry-run --remote
npx supabase@latest db push --remote
```

Expected migration order:

1. `20261114000100_initial_schema.sql`
2. `20261114000200_auth_profiles_and_rls.sql`

Review the dry-run output before confirming the real push. If the CLI reports unexpected pending migrations, stop and investigate before applying.

`db push` does not apply `seed.sql` by default. Continue to step 4.

### Option B — Dashboard SQL Editor

Use this if the CLI is unavailable or the project has no migration history yet.

Before running anything, run this preflight query:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'profiles', 'products', 'product_images', 'carts', 'cart_items',
    'wishlist_items', 'orders', 'order_items', 'reviews'
  )
order by table_name;
```

The result must be empty. If any table already exists, stop: do not rerun the migration blindly.

Run the files exactly once, in order, in the SQL Editor:

1. `supabase/migrations/20261114000100_initial_schema.sql`
2. `supabase/migrations/20261114000200_auth_profiles_and_rls.sql`

If a file fails, stop at the first error. Do not continue to the next file or rerun a partially applied file. Record the error and restore from a backup or recreate the disposable project.

Manual SQL Editor runs do not create Supabase CLI migration history. If CLI history is required later, use the CLI option instead.

## 4. Apply the seed

The seed is idempotent and non-destructive. Run `supabase/seed.sql` in the Dashboard SQL Editor.

Do not use `db push --include-seed` on a production database. For this academic project, running the seed manually is the safest choice because it makes the operation explicit.

Verify:

```sql
select status, count(*) from public.products group by status order by status;
```

Expected:

```text
active   | 7
retired  | 7
```

Check the exact identities and satang prices:

```sql
select id, name, price_satang, status
from public.products
where id in (1,2,3,4,5,6,7,101,102,103,104,105,106,107)
order by id;
```

Expected values:

| ID | Price satang | Status |
|---:|---:|---|
| 1 | 39000 | retired |
| 2 | 59000 | retired |
| 3 | 65000 | retired |
| 4 | 79000 | retired |
| 5 | 69000 | retired |
| 6 | 59000 | retired |
| 7 | 49000 | retired |
| 101 | 59000 | active |
| 102 | 69000 | active |
| 103 | 55000 | active |
| 104 | 49000 | active |
| 105 | 55000 | active |
| 106 | 35000 | active |
| 107 | 99000 | active |

Check the sequence:

```sql
select last_value, is_called from public.products_id_seq;
```

`last_value` must be at least 107 and `is_called` must be true. New products must start at 108 or above.

Check images:

```sql
select count(*) from public.product_images;
```

Expected: `7`.

## 5. Verify RLS and triggers

```sql
select relname, relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and relname in (
    'profiles', 'products', 'product_images', 'carts', 'cart_items',
    'wishlist_items', 'orders', 'order_items', 'reviews'
  )
order by relname;
```

Every row must have `relrowsecurity = true`.

Check the auth-profile triggers:

```sql
select tgname
from pg_trigger
where tgname in (
  'on_auth_user_created',
  'on_auth_user_email_updated',
  'set_review_author_before_insert'
)
order by tgname;
```

All three triggers should exist.

Static checks in `tests/phase2b.test.mjs` verify the files, but they cannot prove runtime RLS behavior. Test with separate anonymous, customer, and admin sessions in the next phase.

## 6. Configure production email confirmation

In **Authentication → Providers → Email**:

- Keep **Confirm email** enabled for production.
- Set the **Site URL** to the deployed application URL.
- Add exact redirect URLs for local and deployed environments.
- Do not disable confirmation merely to make development easier.

Users are created in `auth.users`; the migration trigger creates the matching `profiles` row.

## 7. Create verified demo accounts safely

For development or a supervised demo, use Dashboard-created accounts:

1. Open **Authentication → Users**.
2. Add a customer account with a non-personal demo email.
3. Enable **Auto Confirm User** only for this disposable demo account.
4. Set a unique password in the Dashboard; never put it in Git, `.env.example`, documentation, or chat.
5. Repeat for a separate admin demo account.

For production-like testing, use normal sign-up and click the confirmation email instead of auto-confirming.

Do not reuse a personal password. Delete or rotate demo credentials after the presentation.

## 8. Bootstrap the first admin

After the admin auth user exists and its profile has been created, the project owner can promote it with a one-time SQL statement:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where email = 'admin-demo@example.invalid';
```

Verify exactly one row changed:

```sql
select id, email, role
from public.profiles
where email = 'admin-demo@example.invalid';
```

Do not expose a role-change endpoint to customers. The RLS grants intentionally prevent clients from writing `profiles.role`. Later admin role management must use a server-side, security-definer function with an explicit admin check and last-admin protection.

## 9. Verify that no secret entered the repository

```bash
git status --short
git check-ignore -v .env.local
git grep -n "SUPABASE_SERVICE_ROLE_KEY=" -- . ':!docs' ':!.env.example' || true
```

- `.env.local` must be ignored.
- `.env.example` must contain placeholders only.
- No service-role key may appear in application or browser code.

## 10. Stop before the next phase

Do not yet:

- Add Supabase client packages or auth pages.
- Change product pages, cart, wishlist, checkout, orders, or reviews.
- Import localStorage data.
- Create `place_order()` or admin dashboard functions.
- Delete local browser data.

Before applying to the final presentation project, record:

- Migration versions applied.
- Seed verification output.
- RLS and trigger query output.
- Any project-specific deviations.
