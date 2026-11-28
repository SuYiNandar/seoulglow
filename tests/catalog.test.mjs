import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const loadedModule = { exports: {} }; cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const localRequire = name => {
      if (name in overrides) return overrides[name];
      if (name === 'server-only') return {};
      if (name.startsWith('@/') || name.startsWith('.')) {
        const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(file), name);
        return load([base, `${base}.ts`, `${base}.tsx`].find(p => fs.existsSync(p) && fs.statSync(p).isFile()));
      }
      return require(name);
    };
    new Function('require', 'module', 'exports', code)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }
  return load;
}
const row = { id: 108, name: 'New toner', card_name: 'Toner', brand: 'Brand', category: 'New category', description: 'Created in admin', price_satang: 1999, featured_rank: null,
  status: 'active', image_version: 4, image_create_key: 'private-key', product_images: [{ url: '/products/back.jpg', sort_order: 1 }, { url: '/products/front.jpg', sort_order: 0 }] };
const catalog = loader()('lib/catalog/products.ts');
test('public mapping converts satang, orders images, supports new IDs and omits internal fields', () => {
  const mapped = catalog.toCatalogProduct(row);
  assert.equal(mapped.id, 108); assert.equal(mapped.price, 19.99);
  assert.equal(mapped.cardName, 'Toner'); assert.equal(mapped.image, '/products/front.jpg');
  assert.deepEqual(mapped.images, ['/products/front.jpg','/products/back.jpg']);
  for (const field of ['image_version','image_create_key','status','storage_path']) assert.equal(field in mapped, false);
  assert.equal(row.product_images[0].url, '/products/back.jpg', 'mapping does not mutate rows');
  assert.equal(catalog.toCatalogProduct({ ...row, product_images: [] }).image, '/products/image-unavailable.svg');
  for (const price_satang of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => catalog.toCatalogProduct({ ...row, price_satang }));
});
test('public images cannot request remote origins, traversal or arbitrary internal endpoints', () => {
  for (const url of ['https://evil.invalid/a.jpg', '//evil.invalid/a.jpg', '/products/../api/auth/session', '/api/admin/products', '/products/a.jpg?url=secret', '/products/\\evil']) {
    assert.equal(catalog.safeProductImage(url), '/products/image-unavailable.svg');
  }
  const proxy = '/api/product-images/file/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.webp';
  assert.equal(catalog.safeProductImage(proxy), proxy);
});
function publicApi({ rows = [row], error = null, throws = false } = {}) {
  const calls = [];
  const query = {
    select(fields) { calls.push(['select',fields]); return this; },
    eq(field,value) { calls.push(['eq',field,value]); return this; },
    order(...args) { calls.push(['order',...args]); return this; },
    async abortSignal() { if (throws) throw new Error('private database details'); return { data: rows.filter(p => p.status === 'active'), error }; },
  };
  const load = loader({ react: { cache: fn => fn }, 'next/server': { ...require('next/server'), connection: async () => {} }, '@/lib/product-images/public': { publicImageClient: () => ({ from: table => { calls.push(['from',table]); return query; } }) } });
  return { route: load('app/api/products/route.ts'), calls };
}
test('public endpoint requests only active products and explicit fields and is never cached', async () => {
  const { route, calls } = publicApi({ rows: [row, { ...row,id:1,status:'retired' }, { ...row,id:109,status:'draft' }] });
  const response = await route.GET();
  assert.equal(response.status,200); assert.match(response.headers.get('cache-control'), /no-store/);
  assert.deepEqual((await response.json()).products.map(p => p.id),[108]);
  assert.ok(calls.some(c => c.join(',') === 'eq,status,active'));
  const select = calls.find(c => c[0] === 'select')[1];
  assert.doesNotMatch(select, /\*|image_create_key|image_version|storage_path/);
});
test('catalog empty state differs from SQL/network failures and never falls back to fixtures', async () => {
  const empty = await publicApi({rows:[]}).route.GET();
  assert.deepEqual(await empty.json(), { ok:true, products:[] });
  for (const options of [{error:{message:'secret SQL detail'}},{throws:true}]) {
    const response = await publicApi(options).route.GET();
    assert.equal(response.status,503);
    const body = await response.json(); assert.equal(body.ok,false);
    assert.equal('products' in body,false); assert.doesNotMatch(body.error,/secret|private/);
  }
});
test('cart requires active products and matching current prices and names, including new IDs', () => {
  const product = catalog.toCatalogProduct(row);
  const cart = [{id:108,name:product.name,price:19.99,quantity:3}];
  assert.equal(catalog.cartCatalogIssue(cart,[product]),null);
  assert.match(catalog.cartCatalogIssue(cart,[]), /unavailable/);
  assert.match(catalog.cartCatalogIssue(cart,[{...product,price:20}]), /prices have changed/);
  assert.match(catalog.cartCatalogIssue(cart,[{...product,name:'Edited name'}]), /details/);
  assert.equal(loader()('lib/stored-data.ts').validateCart(cart).invalid,false);
  assert.equal(loader()('lib/stored-data.ts').validateWishlist([108,1001]).invalid,false);
});
test('cart totals use integer satang arithmetic for fractional THB prices', () => {
  const calculate = loader()('lib/cart-totals.ts').calculateCartTotals;
  assert.deepEqual(calculate([{id:108,name:'A',price:0.1,quantity:1},{id:109,name:'B',price:0.2,quantity:1}]), {totalItems:2,subtotal:0.3});
});
test('client adapter handles server failures, network failures and malformed results without a fallback', async () => {
  const original = globalThis.fetch;
  const { fetchActiveProducts } = loader()('lib/catalog/client.ts');
  try {
    globalThis.fetch = async (url,options) => {
      assert.equal(url,'/api/products'); assert.equal(options.cache,'no-store');
      return Response.json({ok:true,products:[catalog.toCatalogProduct(row)]});
    };
    assert.equal((await fetchActiveProducts())[0].id,108);
    for (const response of [Response.json({ok:false},{status:503}), Response.json({ok:true,products:null})]) {
      globalThis.fetch = async () => response; await assert.rejects(fetchActiveProducts(),/unavailable/);
    }
    globalThis.fetch = async () => { throw new Error('offline'); }; await assert.rejects(fetchActiveProducts(), /offline/);
  } finally { globalThis.fetch = original; }
});
