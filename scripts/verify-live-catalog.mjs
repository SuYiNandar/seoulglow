// Read-only integration check. Never logs credentials or writes to Supabase.
import assert from 'node:assert/strict';
const origin = process.argv[2] ?? 'http://127.0.0.1:3101';
const response = await fetch(`${origin}/api/products`);
assert.equal(response.status, 200);
assert.match(response.headers.get('cache-control'), /no-store/);
const { ok, products } = await response.json();
assert.equal(ok, true);
assert.equal(products.length, 7, 'expected the current seven-product collection');
assert.deepEqual(products.map(p => p.id).sort((a,b) => a-b), [101,102,103,104,105,106,107]);
for (const product of products) {
  assert.ok(Number.isFinite(product.price) && product.price >= 0);
  for (const field of ['image_version','image_create_key','storage_path','created_at','updated_at']) assert.equal(field in product, false);
  const photo = await fetch(`${origin}${product.image}`);
  assert.equal(photo.status, 200, `photo for ${product.id}`);
}
console.log('PASS: seven active products, public fields, prices, images and no-store response.');
for (const route of ['/', '/shop', '/products/101', '/products/107', '/cart', '/wishlist', '/checkout', '/orders', '/login']) {
  const page = await fetch(`${origin}${route}`);
  assert.equal(page.status, 200, route);
  const html = await page.text();
  assert.doesNotMatch(html, /NEXT_HTTP_ERROR_FALLBACK;500|Application error: a server-side exception/);
  console.log(`PASS: ${route} responds successfully`);
}
for (const method of ['GET', 'POST', 'PATCH']) {
  const denied = await fetch(`${origin}/api/admin/products`, { method });
  assert.equal(denied.status, 401, `${method} must reject anonymous access`);
}
const admin = await fetch(`${origin}/admin/products`, { redirect: 'manual' });
assert.ok([200,307].includes(admin.status));
if (admin.status === 307) assert.match(admin.headers.get('location'), /\/login/);
else assert.match(await admin.text(), /NEXT_REDIRECT.*\/login/);
console.log('PASS: anonymous admin page and GET/POST/PATCH authorization guards.');
for (const id of ['1','7','999999','invalid']) {
  const page = await fetch(`${origin}/products/${id}`);
  // Next streams the shared shell before a nested notFound(), so HTTP may be 200.
  assert.ok([200,404].includes(page.status));
  const html = await page.text();
  assert.match(html, /NEXT_HTTP_ERROR_FALLBACK;404|Product unavailable/);
  assert.doesNotMatch(html, /Add to Cart —/);
  console.log(`PASS: unavailable product ${id} has no purchase controls`);
}
