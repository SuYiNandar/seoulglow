import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const schema = read('supabase/migrations/20261114000100_initial_schema.sql');
const security = read('supabase/migrations/20261114000200_auth_profiles_and_rls.sql');
const seed = read('supabase/seed.sql');
const envExample = read('.env.example');
const gitignore = read('.gitignore');
const config = read('supabase/config.toml');
const setupDoc = read('docs/phase2b-supabase-setup.md');

const tables = [
  'profiles',
  'products',
  'product_images',
  'carts',
  'cart_items',
  'wishlist_items',
  'orders',
  'order_items',
  'reviews',
];

function tableBlock(sql, table) {
  const start = sql.indexOf(`create table public.${table} (`);
  assert.notEqual(start, -1, `missing table ${table}`);
  const end = sql.indexOf('\n);', start);
  assert.notEqual(end, -1, `unterminated table ${table}`);
  return sql.slice(start, end + 3);
}

function between(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  assert.ok(start >= 0 && end > start, `missing markers ${startMarker} and ${endMarker}`);
  return source.slice(start + startMarker.length, end);
}

const productRows = [...between(seed, '-- BEGIN seed_products', '-- END seed_products')
  .matchAll(/^\s*\((\d+), '([^']*)', '([^']*)', (null|'[^']*'), '([^']*)', '([^']*)', (\d+), '(active|retired)', (null|\d+)\),?$/gm)]
  .map((match) => ({
    id: Number(match[1]),
    name: match[2],
    brand: match[3],
    cardName: match[4],
    category: match[5],
    description: match[6],
    priceSatang: Number(match[7]),
    status: match[8],
    featuredRank: match[9] === 'null' ? null : Number(match[9]),
  }));

const imageRows = [...between(seed, '-- BEGIN seed_product_images', '-- END seed_product_images')
  .matchAll(/^\s*\((\d+), '([^']*)', '([^']*)', (\d+)\),?$/gm)]
  .map((match) => ({
    productId: Number(match[1]),
    url: match[2],
    alt: match[3],
    sortOrder: Number(match[4]),
  }));

test('migrations are versioned and ordered before the seed', () => {
  const files = fs.readdirSync(path.join(root, 'supabase/migrations'))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  assert.deepEqual(files, [
    '20261114000100_initial_schema.sql',
    '20261114000200_auth_profiles_and_rls.sql',
    '20261119000100_product_image_management.sql',
  ]);
  assert.match(config, /sql_paths = \["\.\/seed\.sql"\]/);
});

test('all nine tables exist and have row level security enabled', () => {
  for (const table of tables) {
    assert.match(schema, new RegExp(`create table public\\.${table} \\(`));
    assert.match(security, new RegExp(`alter table public\\.${table} enable row level security;`));
  }
});

test('profiles are tied to auth users and cannot self-assign admin', () => {
  const profiles = tableBlock(schema, 'profiles');
  assert.match(profiles, /id uuid primary key references auth\.users \(id\) on delete cascade/);
  assert.match(profiles, /role text not null default 'customer'/);
  assert.match(profiles, /role in \('customer', 'admin'\)/);
  assert.match(security, /create trigger on_auth_user_created/);
  assert.match(security, /create trigger on_auth_user_email_updated/);
  assert.match(security, /grant update \(display_name, updated_at\) on table public\.profiles to authenticated/);
  assert.doesNotMatch(security, /grant\s+update\s*\([^)]*\brole\b/i);
  assert.doesNotMatch(security, /grant\s+(insert|delete)[^;]*on table public\.profiles/i);
});

test('money and order snapshots use integer satang', () => {
  assert.match(tableBlock(schema, 'products'), /price_satang bigint not null/);
  assert.match(tableBlock(schema, 'orders'), /subtotal_satang bigint not null/);
  assert.match(tableBlock(schema, 'orders'), /total_satang bigint not null/);
  assert.match(tableBlock(schema, 'order_items'), /unit_price_satang bigint not null/);
  assert.match(
    tableBlock(schema, 'order_items'),
    /line_total_satang bigint generated always as \(unit_price_satang \* quantity\) stored/,
  );
  assert.doesNotMatch(schema, /\b(price|total|subtotal)\w*\s+(numeric|decimal|money|real|double precision)\b/i);
});

test('seed preserves the seven active and seven retired identities and satang prices', () => {
  assert.equal(productRows.length, 14);
  assert.deepEqual(
    productRows.filter((row) => row.status === 'active').map((row) => row.id).sort((a, b) => a - b),
    [101, 102, 103, 104, 105, 106, 107],
  );
  assert.deepEqual(
    productRows.filter((row) => row.status === 'retired').map((row) => row.id).sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7],
  );

  const expected = new Map([
    [101, ['Heartleaf 77 Soothing Toner, 250ml', 59000, 1]],
    [102, ['Madagascar Centella Ampoule, 100ml', 69000, null]],
    [103, ['DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml', 55000, 2]],
    [104, ['1025 Dokdo Cleanser, 150ml', 49000, null]],
    [105, ['Hyaluronic Acid Watery Sun Gel, 50ml', 55000, null]],
    [106, ['Ink Mood Glowy Tint — #03 Rose In Mind', 35000, 3]],
    [107, ['Shadow Palette #01 Sugar Brownie', 99000, 4]],
    [1, ['Juicy Lasting Tint', 39000, null]],
    [2, ['Relief Sun Sunscreen', 59000, null]],
    [3, ['Advanced Snail 96 Essence', 65000, null]],
    [4, ['Lip Sleeping Mask', 79000, null]],
    [5, ['Ceramide Ato Lotion', 69000, null]],
    [6, ['Ceramide Ato Concentrate Cream', 59000, null]],
    [7, ['Ceramide Ato Top to Toe Wash', 49000, null]],
  ]);

  for (const row of productRows) {
    const [name, priceSatang, featuredRank] = expected.get(row.id);
    assert.equal(row.name, name, `name for product ${row.id}`);
    assert.equal(row.priceSatang, priceSatang, `price for product ${row.id}`);
    assert.equal(row.featuredRank, featuredRank, `featured rank for product ${row.id}`);
    assert.equal(row.status, row.id >= 101 ? 'active' : 'retired');
  }

  assert.match(seed, /on conflict \(id\) do nothing/);
  assert.doesNotMatch(seed, /\b(delete\s+from|truncate\s+table|update\s+public\.products)\b/i);
  assert.match(schema, /alter table public\.products alter column id restart with 108/);
  assert.match(seed, /greatest\(coalesce\(\(select max\(id\) from public\.products\), 107\), 107\)/);
});

test('catalog and customer grants cannot remap identities or ownership', () => {
  const productInsert = security.match(
    /grant insert \(([^)]*)\)\s+on table public\.products to authenticated/,
  );
  const productUpdate = security.match(
    /grant update \(([^)]*)\)\s+on table public\.products to authenticated/,
  );
  assert.ok(productInsert);
  assert.ok(productUpdate);
  assert.doesNotMatch(productInsert[1], /\bid\b|created_at|updated_at/);
  assert.doesNotMatch(productUpdate[1], /\bid\b|created_at/);
  assert.match(productUpdate[1], /\bstatus\b/);
  assert.doesNotMatch(security, /grant\s+(insert|update)\s+on table public\.products to authenticated/i);

  const imageInsert = security.match(
    /grant insert \(([^)]*)\) on table public\.product_images to authenticated/,
  );
  assert.ok(imageInsert);
  assert.doesNotMatch(imageInsert[1], /\bid\b|created_at/);

  const cartUpdate = security.match(
    /grant update \(([^)]*)\) on table public\.carts to authenticated/,
  );
  const cartItemUpdate = security.match(
    /grant update \(([^)]*)\) on table public\.cart_items to authenticated/,
  );
  const wishlistInsert = security.match(
    /grant insert \(([^)]*)\) on table public\.wishlist_items to authenticated/,
  );
  assert.ok(cartUpdate);
  assert.ok(cartItemUpdate);
  assert.ok(wishlistInsert);
  assert.equal(cartUpdate[1].trim(), 'updated_at');
  assert.equal(cartItemUpdate[1].trim(), 'quantity, updated_at');
  assert.equal(wishlistInsert[1].trim(), 'user_id, product_id');
});

test('seed images use the existing active product photos', () => {
  assert.equal(imageRows.length, 7);
  const expected = new Map([
    [101, '/products/anua.jpeg'],
    [102, '/products/cen.jpeg'],
    [103, '/products/torriden.jpeg'],
    [104, '/products/roung.jpeg'],
    [105, '/products/isntree.jpeg'],
    [106, '/products/ink.jpeg'],
    [107, '/products/sugar.jpeg'],
  ]);
  for (const image of imageRows) {
    assert.equal(image.url, expected.get(image.productId));
    assert.equal(image.sortOrder, 0);
    assert.ok(fs.existsSync(path.join(root, 'public', image.url)));
  }
  assert.match(seed, /on conflict \(product_id, sort_order\) do nothing/);
});

test('orders preserve legacy source and demo metrics, and never trust client totals', () => {
  const orders = tableBlock(schema, 'orders');
  assert.match(orders, /idempotency_key uuid not null/);
  assert.match(orders, /source in \('web_demo', 'legacy_import'\)/);
  assert.match(orders, /source = 'legacy_import'\s+or \(/);
  assert.match(orders, /total_satang = subtotal_satang \+ shipping_satang/);
  assert.match(orders, /constraint orders_web_demo_shipping_required/);
  assert.match(schema, /Neither is a genuine paid sale/);
  assert.match(security, /grant select on table public\.orders to authenticated/);
  assert.doesNotMatch(security, /grant\s+(insert|update|delete)[^;]*on table public\.orders/i);
  assert.doesNotMatch(security, /on public\.orders for (insert|update|delete)/);
});

test('order items are immutable snapshots and may outlive products', () => {
  const items = tableBlock(schema, 'order_items');
  assert.match(items, /product_id integer references public\.products \(id\) on delete set null/);
  assert.match(items, /product_name text not null/);
  assert.match(items, /unit_price_satang bigint not null/);
  assert.match(items, /quantity integer not null/);
  assert.match(items, /constraint order_items_quantity_positive check \(quantity > 0\)/);
  assert.match(schema, /Do not resolve order display data from the current product row/);
});

test('reviews require one authenticated customer per product and keep legacy reviews local', () => {
  const reviews = tableBlock(schema, 'reviews');
  assert.match(reviews, /user_id uuid not null references public\.profiles \(id\) on delete cascade/);
  assert.match(reviews, /constraint reviews_product_user_unique unique \(product_id, user_id\)/);
  assert.doesNotMatch(reviews, /legacy_import/);
  assert.doesNotMatch(reviews, /\bsource\b/);
  assert.match(security, /create trigger set_review_author_before_insert/);
  assert.match(security, /grant insert \(product_id, rating, comment\) on table public\.reviews/);
  assert.match(security, /grant update \(rating, comment, updated_at\) on table public\.reviews/);
  assert.doesNotMatch(security, /grant insert \([^)]*(user_id|author_name|is_hidden)[^)]*\) on table public\.reviews/);
  assert.doesNotMatch(security, /grant update \([^)]*is_hidden[^)]*\) on table public\.reviews/);
});

test('RLS policies cover every table and do not allow product deletion', () => {
  const policyTables = new Set([...security.matchAll(/create policy\s+"[^"]+"\s+on public\.(\w+)/g)]
    .map((match) => match[1]));
  for (const table of tables) {
    assert.ok(policyTables.has(table), `missing policy for ${table}`);
  }

  assert.match(security, /using \(status = 'active'\)/);
  assert.match(security, /using \(is_hidden = false\)/);
  assert.match(security, /using \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.doesNotMatch(security, /on public\.products for delete/);
  assert.doesNotMatch(security, /grant\s+delete[^;]*on table public\.products/i);
  assert.match(security, /security definer\s+set search_path = ''/);
  assert.match(security, /grant execute on function public\.is_admin\(\) to authenticated/);
});

test('environment example is safe and committed while real env files stay ignored', () => {
  assert.match(envExample, /NEXT_PUBLIC_SUPABASE_URL=/);
  assert.match(envExample, /NEXT_PUBLIC_SUPABASE_ANON_KEY=/);
  assert.doesNotMatch(envExample, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(envExample, /# SUPABASE_SERVICE_ROLE_KEY=/);
  assert.match(gitignore, /^!\.env\.example$/m);
  assert.match(setupDoc, /Confirm email/);
  assert.match(setupDoc, /Auto Confirm User/);
  assert.match(setupDoc, /update public\.profiles/);
});
