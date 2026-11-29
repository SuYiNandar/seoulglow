import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Run the real TypeScript modules with the project's existing compiler, without
// emitting files or adding a test dependency. UI-handler tests simulate hooks;
// they do not replace browser/hydration tests.
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const loadedModule = { exports: {} };
    cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const localRequire = (name) => {
      if (Object.hasOwn(overrides, name)) return overrides[name];
      // Preserve legacy-storage/UI regression fixtures; the shared Supabase adapter has its own tests.
      if (name === './reviews/shared-store') return { getSharedReviewStore: load('lib/stores/review-store.ts').getReviewStore };
      // Existing UI regressions use a deterministic live-catalog boundary. The
      // actual HTTP adapter and public query are covered in catalog.test.mjs.
      const fixtureProducts = () => load(path.join(root, 'data/products.ts')).products.map(p => ({
        ...p, featuredRank: [101,103,106,107].includes(p.id) ? [101,103,106,107].indexOf(p.id) + 1 : null,
      }));
      if (name === '@/lib/catalog/client') return { fetchActiveProducts: async () => fixtureProducts() };
      if (name === '@/lib/catalog/server') return { readActiveProducts: async () => fixtureProducts() };
      if (name === '@/lib/catalog/use-catalog') return { useCatalog: () => ({ products: fixtureProducts(), loading: false, error: null, reload: async () => {} }) };
      if (name.startsWith('@/') || name.startsWith('.')) {
        const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(file), name);
        const target = [base, `${base}.ts`, `${base}.tsx`].find(p => fs.existsSync(p) && fs.statSync(p).isFile());
        if (!target) throw Error(`Cannot resolve ${name}`);
        return load(target);
      }
      return require(name);
    };
    new Function('require', 'module', 'exports', code)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }
  return load;
}

let accountWishlistFixture;
function browser() {
  accountWishlistFixture = { ids: [] };
  const data = new Map();
  const events = new EventTarget();
  const listeners = new Map();
  const failures = { read: false, write: false, key: null };
  let writes = 0;
  globalThis.window = {
    localStorage: {
      getItem(key) { if (failures.read) throw Error('Storage denied'); return data.get(key) ?? null; },
      setItem(key, value) {
        if (failures.write || failures.key === key) throw Error('Storage quota exceeded');
        writes++; data.set(key, value);
      },
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn); events.addEventListener(type, fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); events.removeEventListener(type, fn); },
    confirm: () => true,
  };
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  return {
    data, failures, listeners, accountWishlist: accountWishlistFixture, writes: () => writes,
    fire(type, key) { const event = new Event(type); Object.defineProperty(event, 'key', { value: key }); events.dispatchEvent(event); },
  };
}
const review = (id, rating = 5) => ({ id, name: 'Demo', rating, comment: 'Useful product', date: '2026-11-04T00:00:00.000Z' });
const item = { id: 101, name: 'Heartleaf 77 Soothing Toner, 250ml', price: 590, quantity: 2 };
const order = { orderId: 'SG-test', createdAt: '2026-11-04T00:00:00.000Z', items: [item], totalItems: 2, total: 1180, status: 'Demo Confirmed' };
const key = 'seoulglow-reviews-101';
function reviewStore(load = loader()) {
  return load('lib/browser-store.ts').createBrowserStore(key, 'reviews', load('lib/stored-data.ts').validateReviews);
}
function nodes(tree, result = []) {
  if (!tree || typeof tree !== 'object') return result;
  if (Array.isArray(tree)) tree.forEach(child => nodes(child, result));
  else { result.push(tree); nodes(tree.props?.children, result); }
  return result;
}
function text(tree) {
  if (tree == null || typeof tree === 'boolean') return '';
  if (typeof tree !== 'object') return String(tree);
  return Array.isArray(tree) ? tree.map(text).join('') : text(tree.props?.children);
}
// Resolve only the async server child for content assertions. Client components
// stay as elements and continue to have their own handler tests.
async function resolveProductDetails(Page, props) {
  const shell = Page(props);
  const boundary = nodes(shell).find(n => n.type === React.Suspense);
  assert.ok(boundary, 'product URL data must render inside Suspense');
  const child = boundary.props.children;
  return child.type(child.props);
}
const uiStubs = {
  'next/link': { default: 'a' }, 'next/image': { default: 'img' },
  'next/navigation': { notFound() { throw Error('NOT_FOUND'); } },
};
function harness(overrides = {}) {
  let active;
  const contexts = new Map();
  const hooks = {
    ...React,
    // DOM focus requires browser testing; handler simulations do not run focus effects.
    useEffect: () => {},
    useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    useContext: context => contexts.get(context),
    useState(initial) {
      const c = active, i = c.index++;
      if (!(i in c.state)) c.state[i] = initial;
      return [c.state[i], value => { c.state[i] = typeof value === 'function' ? value(c.state[i]) : value; }];
    },
    useRef(initial) {
      const c = active, i = c.index++;
      if (!(i in c.state)) c.state[i] = { current: initial };
      return c.state[i];
    },
  };
  // Authenticated wishlist-service boundary for UI-only handler tests.
  // The real account store and server/RLS query contract have separate regressions.
  const accountStore = {
    subscribe: () => () => {},
    getSnapshot: () => ({ wishlist: accountWishlistFixture.ids, userId: 'fixture-user', isLoaded: true, error: null }),
    getServerSnapshot: () => ({ wishlist: [], userId: null, isLoaded: false, error: null }),
    async change(id, action) {
      if (!Number.isSafeInteger(id) || id <= 0) return false;
      if (action === 'add') {
        try {
          const read = overrides['@/lib/catalog/client']?.fetchActiveProducts ?? (async () => load('data/products.ts').products);
          if (!(await read()).some(product => product.id === id)) return false;
        } catch { return false; }
        accountWishlistFixture.ids = [...new Set([...accountWishlistFixture.ids, id])];
      } else accountWishlistFixture.ids = accountWishlistFixture.ids.filter(saved => saved !== id);
      return true;
    },
  };
  const load = loader({ ...uiStubs, './account-wishlist-store': { accountWishlistStore: accountStore }, ...overrides, react: hooks });
  const ReviewEditForm = load('components/ReviewEditForm.tsx').default;

  // Expand the stateless editor so existing handler tests still exercise its real controls.
  // Components with hooks continue to run through mount; no hook behavior is bypassed here.
  function expandEditor(tree) {
    if (Array.isArray(tree)) return tree.map(expandEditor);
    if (!React.isValidElement(tree)) return tree;
    if (tree.type === ReviewEditForm) return expandEditor(tree.type(tree.props));
    return React.cloneElement(tree, undefined, expandEditor(tree.props.children));
  }
  function mount(fn, props = {}) {
    const c = { state: [], index: 0, tree: null };
    c.render = () => {
      active = c; c.index = 0; c.tree = expandEditor(fn(props));
      if (c.tree?.props && 'value' in c.tree.props) contexts.set(c.tree.type, c.tree.props.value);
      return c.tree;
    };
    c.render(); return c;
  }
  return { load, mount };
}

test('validators reject malformed records, invalid quantities/IDs, duplicate IDs and incorrect totals', () => {
  const v = loader()('lib/stored-data.ts');
  assert.equal(v.validateCart([item]).invalid, false);
  for (const quantity of [0, -1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(v.validateCart([{ ...item, quantity }]).invalid, true);
  }
  assert.equal(v.validateCart([{ ...item, price: 1 }]).invalid, false, 'stored prices are snapshots; live price validation occurs at checkout');
  assert.equal(v.validateCart([{ ...item, price: -1 }]).invalid, true);
  assert.equal(v.validateWishlist([1, 1, 999, null]).invalid, true);
  assert.deepEqual(v.validateWishlist([1, 1, 999, null]).data, [1, 999]);
  assert.equal(v.validateOrders([order]).invalid, false);
  assert.equal(v.validateOrders([{ ...order, items: [{ ...item, price: 19.99 }], total: 39.98 }]).invalid, false);
  for (const bad of [{}, null, { ...order, total: 1 }, { ...order, totalItems: 1 }, { ...order, items: [null] }]) {
    assert.equal(v.validateOrders([bad]).invalid, true);
  }
  for (const rating of [0, 6, 1.5, '5', NaN]) assert.equal(v.validateReviews([review('bad', rating)]).invalid, true);
  assert.equal(v.validateReviews([review('a'), review('a')]).invalid, true);
  assert.equal(v.validateReviews([{ ...review('a'), date: 'bad' }]).invalid, true);
  assert.equal(v.validateReviews([null]).invalid, true);
  assert.equal(v.validateOrders([{ ...order, items: [{ ...item, id: 999 }] }]).invalid, false, 'historical orders retain old product IDs');
});

test('reading corrupt or partly invalid data never rewrites it; unsafe writes are blocked', async () => {
  const b = browser(); const store = reviewStore();
  for (const raw of ['{broken', 'null', '{}', JSON.stringify([review('valid'), review('invalid', 6)])]) {
    b.data.set(key, raw);
    assert.match(store.getSnapshot().error, /left untouched/);
    assert.equal(await store.update(current => [review('new'), ...current]), false);
    assert.equal(b.data.get(key), raw);
  }
  assert.equal(b.writes(), 0);
  assert.deepEqual(store.getSnapshot().data.map(r => r.id), ['valid']);
});

test('stale review instances append to latest storage and cannot resurrect deleted reviews', async () => {
  const b = browser(); const a = reviewStore(), stale = reviewStore();
  a.getSnapshot(); stale.getSnapshot();
  assert.equal(await a.update(current => [review('first'), ...current]), true);
  assert.equal(await stale.update(current => [review('second', 3), ...current]), true);
  assert.deepEqual(JSON.parse(b.data.get(key)).map(r => r.id), ['second', 'first']);
  await a.update(current => current.filter(r => r.id !== 'first'));
  await stale.update(current => [review('third'), ...current]);
  assert.deepEqual(JSON.parse(b.data.get(key)).map(r => r.id), ['third', 'second']);
});

test('Web Locks serialize concurrent review writers', async () => {
  const b = browser(); let tail = Promise.resolve(); const names = [];
  navigator.locks = { request(name, fn) { names.push(name); const work = tail.then(fn); tail = work.catch(() => {}); return work; } };
  const a = reviewStore(), c = reviewStore();
  await Promise.all([a.update(current => [review('a'), ...current]), c.update(current => [review('b'), ...current])]);
  assert.equal(JSON.parse(b.data.get(key)).length, 2);
  assert.deepEqual(names, [`seoulglow:${key}`, `seoulglow:${key}`]);
});

test('subscribers update immediately; cross-tab storage/focus events refresh and clean up listeners', async () => {
  const b = browser(); const store = reviewStore(); let calls = 0;
  const stop = store.subscribe(() => { calls++; });
  await store.update(() => [review('a')]); assert.equal(calls, 1);
  b.data.set(key, JSON.stringify([review('b', 2)])); b.fire('storage', key);
  assert.equal(store.getSnapshot().data[0].rating, 2);
  b.fire('storage', 'unrelated'); assert.equal(calls, 2);
  b.data.set(key, '[]'); b.fire('focus'); assert.equal(store.getSnapshot().data.length, 0);
  b.fire('storage', null); assert.equal(calls, 4);
  stop(); assert.equal(b.listeners.get('storage').size, 0); assert.equal(b.listeners.get('focus').size, 0);
});

test('storage read/write failures preserve data, report errors and allow retry', async () => {
  const b = browser(); b.data.set(key, JSON.stringify([review('existing')])); const store = reviewStore();
  const loaded = store.getSnapshot(); assert.equal(store.getSnapshot(), loaded, 'snapshot identity is stable');
  b.failures.write = true;
  assert.equal(await store.update(() => []), false);
  assert.match(store.getSnapshot().error, /quota/); assert.equal(store.getSnapshot().data.length, 1);
  b.failures.write = false; assert.equal(await store.update(current => [review('new'), ...current]), true);
  assert.equal(store.getSnapshot().error, null);
  b.failures.read = true; const denied = store.getSnapshot(); assert.equal(store.getSnapshot(), denied);
  assert.equal(await store.update(() => []), false); assert.equal(JSON.parse(b.data.get(key)).length, 2);
  b.failures.read = false; assert.equal(store.getSnapshot().error, null);
});

test('server snapshot never reads browser data and renders cart loading state', () => {
  const b = browser(); b.data.set('seoulglow-cart', JSON.stringify([item]));
  const load = loader(uiStubs);
  const { cartStore } = load('lib/stores.ts');
  assert.equal(cartStore.getServerSnapshot(), cartStore.getServerSnapshot());
  assert.deepEqual(cartStore.getServerSnapshot(), { data: [], isLoaded: false, error: null });
  const { CartProvider } = load('context/CartContext.tsx');
  const { WishlistProvider } = load('context/WishlistContext.tsx');
  const CartPage = load('app/cart/page.tsx').default;
  const html = renderToStaticMarkup(React.createElement(CartProvider, null, React.createElement(WishlistProvider, null, React.createElement(CartPage))));
  assert.match(html, /Loading cart/); assert.equal(b.writes(), 0);
});

test('cart and wishlist operations persist, reject invalid updates, and reload', async () => {
  const b = browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  await cart.tree.props.value.addToCart(item, 2); cart.render();
  await cart.tree.props.value.addToCart(item); cart.render();
  assert.equal(cart.tree.props.value.cart[0].quantity, 3);
  assert.equal(await cart.tree.props.value.updateQuantity(101, 1.5), false); cart.render();
  assert.equal(cart.tree.props.value.cart[0].quantity, 3);
  await cart.tree.props.value.updateQuantity(101, 4); cart.render();
  assert.equal(cart.tree.props.value.cart[0].price * 4, 2360);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  await wishlist.tree.props.value.toggleWishlist(102); wishlist.render();
  assert.equal(wishlist.tree.props.value.isInWishlist(102), true);
  assert.deepEqual(b.accountWishlist.ids, [102]);
  const fresh = h.load('lib/browser-store.ts').createBrowserStore('seoulglow-cart', 'cart', h.load('lib/stored-data.ts').validateCart);
  assert.equal(fresh.getSnapshot().data[0].quantity, 4);
  await wishlist.tree.props.value.removeFromWishlist(102); wishlist.render(); assert.deepEqual(wishlist.tree.props.value.wishlist, []);
  await cart.tree.props.value.removeFromCart(101); cart.render(); assert.deepEqual(cart.tree.props.value.cart, []);
});

test('review form submit and confirmed delete update rating; cancel preserves data', async () => {
  const b = browser(); const h = harness();
  const reviews = h.mount(h.load('components/ProductReviews.tsx').default, { productId: 101 });
  const rating = h.mount(h.load('components/ProductRating.tsx').default, { productId: 101 });
  nodes(reviews.tree).find(n => n.type === 'input').props.onChange({ target: { value: 'Student' } });
  nodes(reviews.tree).find(n => n.type === 'textarea').props.onChange({ target: { value: 'Good product' } });
  nodes(reviews.tree).find(n => n.props?.['aria-label'] === '3 stars').props.onClick(); reviews.render();
  await nodes(reviews.tree).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} });
  reviews.render(); rating.render(); assert.match(text(rating.tree), /3.0 \(1 review\)/);
  const remove = nodes(reviews.tree).find(n => n.props?.children === 'Delete Review');
  window.confirm = () => false; await remove.props.onClick(); assert.equal(JSON.parse(b.data.get(key)).length, 1);
  window.confirm = () => true; await remove.props.onClick(); reviews.render(); rating.render();
  assert.equal(JSON.parse(b.data.get(key)).length, 0); assert.match(text(rating.tree), /No reviews yet/);
});

const validCustomer = {
  fullName: "สมใจ ใจดี", email: "somjai@example.com", phone: "+66 81 234 5678",
  address: "12 ถนนสุขุมวิท", city: "กรุงเทพมหานคร", postalCode: "10200",
};

async function checkoutSetup(customer = validCustomer) {
  const b = browser(); const h = harness(); const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  await cart.tree.props.value.addToCart(item, 2);
  await cart.tree.props.value.addToCart({ id: 102, name: 'Madagascar Centella Ampoule, 100ml', price: 690 }); cart.render();
  const checkout = h.mount(h.load('app/checkout/page.tsx').default);
  const field = name => nodes(checkout.tree).find(n => n.props?.name === name);
  function setField(name, value) {
    field(name).props.onChange({ target: { value } }); checkout.render();
  }
  for (const [name, value] of Object.entries(customer)) setField(name, value);
  const focused = [];
  const event = {
    preventDefault() {},
    currentTarget: { querySelector(selector) { return { focus() { focused.push(selector); } }; } },
  };
  return { b, h, cart, checkout, field, setField, focused, event,
    submit: () => nodes(checkout.tree).find(n => n.type === 'form').props.onSubmit(event) };
}

test('checkout saves correct order once, clears cart, and order history displays it', async () => {
  const { b, h, cart, checkout, submit } = await checkoutSetup();
  await Promise.all([submit(), submit()]); cart.render(); checkout.render();
  const orders = JSON.parse(b.data.get('seoulglow-orders'));
  assert.equal(orders.length, 1); assert.equal(orders[0].total, 1870); assert.equal(orders[0].totalItems, 3);
  assert.deepEqual(cart.tree.props.value.cart, []); assert.match(text(checkout.tree), /Demo Order Saved!/);
  const history = h.mount(h.load('app/orders/page.tsx').default);
  assert.match(text(history.tree), /1,870/); assert.match(text(history.tree), new RegExp(orders[0].orderId));
});

test('failed order save keeps the cart and displays error without confirmation', async () => {
  const { b, cart, checkout, submit } = await checkoutSetup(); b.failures.key = 'seoulglow-orders';
  await submit(); cart.render(); checkout.render();
  assert.equal(cart.tree.props.value.cart.length, 2); assert.equal(b.data.has('seoulglow-orders'), false);
  assert.match(text(checkout.tree), /Could not save orders/); assert.doesNotMatch(text(checkout.tree), /Demo Order Saved!/);
});

test('failed cart clear keeps saved order, confirmation, warning and prevents resubmission', async () => {
  const { b, cart, checkout, submit } = await checkoutSetup(); b.failures.key = 'seoulglow-cart';
  await submit(); cart.render(); checkout.render();
  assert.equal(JSON.parse(b.data.get('seoulglow-orders')).length, 1);
  assert.equal(cart.tree.props.value.cart.length, 2); assert.match(text(checkout.tree), /Demo Order Saved!/);
  assert.match(text(checkout.tree), /cart could not be cleared/); assert.equal(nodes(checkout.tree).some(n => n.type === 'form'), false);
});

test('checkout does not erase cart items added while the order is saving', async () => {
  const { b, cart, checkout, submit } = await checkoutSetup();
  const original = window.localStorage.setItem;
  window.localStorage.setItem = (key, value) => {
    original(key, value);
    if (key === 'seoulglow-orders') {
      const items = JSON.parse(b.data.get('seoulglow-cart')); items[0].quantity++;
      b.data.set('seoulglow-cart', JSON.stringify(items));
    }
  };
  await submit(); cart.render(); checkout.render();
  assert.equal(cart.tree.props.value.cart[0].quantity, 3); assert.match(text(checkout.tree), /cart could not be cleared/);
});

test('malformed existing orders are shown safely and are never overwritten at checkout', async () => {
  const { b, h, cart, checkout, submit } = await checkoutSetup(); b.data.set('seoulglow-orders', '[{}]');
  await submit(); cart.render(); checkout.render();
  assert.equal(b.data.get('seoulglow-orders'), '[{}]'); assert.equal(cart.tree.props.value.cart.length, 2);
  const history = h.mount(h.load('app/orders/page.tsx').default);
  assert.match(text(history.tree), /left untouched/);
});

test('product page contains one heading, rating directly below it, and reviews then related products in container', async () => {
  const marker = name => ({ default: name });
  const load = loader({ ...uiStubs,
    '@/components/ProductReviews': marker('Reviews'), '@/components/ProductRating': marker('Rating'),
    '@/components/RelatedProducts': marker('Related'), '@/components/AddToCartButton': marker('Add'),
    '@/components/WishlistButton': marker('Wishlist'), '@/components/Navbar': marker('Navbar'),
  });
  const page = load('app/products/[id]/page.tsx');
  const tree = await resolveProductDetails(page.default, { params: Promise.resolve({ id: '101' }) });
  assert.equal(nodes(tree).filter(n => n.type === 'h1').length, 1);
  assert.equal(nodes(tree).filter(n => n.type === 'Reviews').length, 1);
  const children = React.Children.toArray(tree.props.children);
  assert.equal(children.at(-2).type, 'Reviews'); assert.equal(children.at(-1).type, 'Related');
  const details = nodes(tree).find(n => Array.isArray(n.props?.children) && n.props.children.some(child => child?.type === 'h1'));
  const detailChildren = React.Children.toArray(details.props.children);
  assert.equal(detailChildren[detailChildren.findIndex(n => n.type === 'h1') + 1].type, 'Rating');
  assert.ok(nodes(tree).some(n => n.type === 'Add')); assert.ok(nodes(tree).some(n => n.type === 'Wishlist'));
  assert.equal(page.generateStaticParams, undefined, 'new database IDs must not depend on a generated static catalog');
  await assert.rejects(resolveProductDetails(page.default, { params: Promise.resolve({ id: '999' }) }), /NOT_FOUND/);
});

test('invalid stored review entries cannot crash either review UI and valid ratings stay consistent', () => {
  const b = browser(); const h = harness();
  const raw = JSON.stringify([review('valid', 4), review('bad', 6), null]); b.data.set(key, raw);
  const reviews = h.mount(h.load('components/ProductReviews.tsx').default, { productId: 101 });
  const rating = h.mount(h.load('components/ProductRating.tsx').default, { productId: 101 });
  assert.match(text(reviews.tree), /4.0 \/ 5/); assert.match(text(rating.tree), /4.0 \(1 review\)/);
  assert.match(text(reviews.tree), /left untouched/); assert.equal(b.data.get(key), raw);
});

test('failed review submission preserves the form and failed deletion preserves rating and reviews', async () => {
  const b = browser(); b.data.set(key, JSON.stringify([review('existing', 4)])); const h = harness();
  const reviews = h.mount(h.load('components/ProductReviews.tsx').default, { productId: 101 });
  const rating = h.mount(h.load('components/ProductRating.tsx').default, { productId: 101 });
  nodes(reviews.tree).find(n => n.type === 'input').props.onChange({ target: { value: 'Keep my name' } });
  nodes(reviews.tree).find(n => n.type === 'textarea').props.onChange({ target: { value: 'Keep my draft' } }); reviews.render();
  b.failures.write = true;
  await nodes(reviews.tree).find(n => n.type === 'form').props.onSubmit({ preventDefault() {} }); reviews.render();
  assert.equal(nodes(reviews.tree).find(n => n.type === 'input').props.value, 'Keep my name');
  assert.equal(nodes(reviews.tree).find(n => n.type === 'textarea').props.value, 'Keep my draft');
  assert.match(text(reviews.tree), /Could not save reviews/);
  await nodes(reviews.tree).find(n => n.props?.children === 'Delete Review').props.onClick(); rating.render();
  assert.equal(JSON.parse(b.data.get(key)).length, 1); assert.match(text(rating.tree), /4.0 \(1 review\)/);
});

test('queued quantity clicks apply to the latest cart instead of losing an increment', async () => {
  browser(); let tail = Promise.resolve();
  navigator.locks = { request(_name, fn) { const next = tail.then(fn); tail = next.catch(() => {}); return next; } };
  const h = harness(); const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  await cart.tree.props.value.addToCart(item); cart.render();
  const update = cart.tree.props.value.updateQuantity;
  await Promise.all([update(101, current => current + 1), update(101, current => current + 1)]);
  cart.render(); assert.equal(cart.tree.props.value.cart[0].quantity, 3);
});

// Phase 2A: inline editing uses the same real store and simulated UI hooks as Phase 1.
function editingSetup(initial = [review('first', 5), review('second', 3)]) {
  const b = browser(); b.data.set(key, JSON.stringify(initial));
  const h = harness();
  const reviews = h.mount(h.load('components/ProductReviews.tsx').default, { productId: 101 });
  const rating = h.mount(h.load('components/ProductRating.tsx').default, { productId: 101 });
  const card = (id) => nodes(reviews.tree).find(n => n.type === 'article' && n.key === id);
  const button = (tree, label) => nodes(tree).find(n => n.type === 'button' && n.props.children === label);
  const form = () => nodes(reviews.tree).find(n => n.type === 'form' && n.props['aria-label']?.startsWith('Edit review by'));
  const start = (id = 'first') => { button(card(id), 'Edit Review').props.onClick(); reviews.render(); };
  const setComment = value => { nodes(form()).find(n => n.type === 'textarea').props.onChange({ target: { value } }); reviews.render(); };
  const setRating = value => { nodes(form()).find(n => n.props?.['aria-label'] === `Rate ${value} out of 5 stars`).props.onClick(); reviews.render(); };
  const save = async () => { await form().props.onSubmit({ preventDefault() {} }); reviews.render(); rating.render(); };
  return { b, h, reviews, rating, card, button, form, start, setComment, setRating, save };
}

test('edit review: opening editor loads original values and labelled controls without writing', () => {
  const e = editingSetup(); const raw = e.b.data.get(key); e.start('second');
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Useful product');
  assert.equal(nodes(e.form()).find(n => n.props?.['aria-label'] === 'Rate 3 out of 5 stars').props['aria-pressed'], true);
  const textarea = nodes(e.form()).find(n => n.type === 'textarea');
  assert.ok(nodes(e.form()).some(n => n.type === 'label' && n.props.htmlFor === textarea.props.id));
  assert.equal(nodes(e.reviews.tree).filter(n => n.type === 'form').length, 2, 'add form plus one inline form');
  assert.equal(e.b.data.get(key), raw); assert.equal(e.b.writes(), 0);
});

test('edit review: saving updates only the chosen review, preserves identity and count, and updates average/subscribers', async () => {
  const original = { ...review('first', 5), name: 'Original customer', extra: 'Preserve metadata' };
  const other = review('second', 3); const e = editingSetup([original, other]);
  const store = e.h.load('lib/stores.ts').getReviewStore(101); const observed = [];
  const stop = store.subscribe(() => observed.push(e.h.load('lib/stored-data.ts').reviewSummary(store.getSnapshot().data)));
  e.start(); e.setRating(1); e.setComment('  Updated experience  '); await e.save();
  const saved = JSON.parse(e.b.data.get(key));
  assert.deepEqual(saved, [{ ...original, rating: 1, comment: 'Updated experience' }, other]);
  assert.equal(saved.length, 2); assert.equal(e.form(), undefined);
  assert.match(text(e.card('first')), /Updated experience/); assert.match(text(e.rating.tree), /2.0 \(2 reviews\)/);
  assert.match(text(e.reviews.tree), /Review updated\./);
  assert.deepEqual(observed.at(-1), { reviewCount: 2, averageRating: 2 }); stop();
});

test('edit review: cancel discards drafts without touching saved data and reopening loads original', () => {
  const e = editingSetup(); const raw = e.b.data.get(key);
  e.start(); e.setComment('Unsaved'); e.setRating(1);
  e.button(e.form(), 'Cancel').props.onClick(); e.reviews.render();
  assert.equal(e.form(), undefined); assert.equal(e.b.data.get(key), raw); assert.equal(e.b.writes(), 0);
  assert.match(text(e.card('first')), /Useful product/); e.start();
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Useful product');
  assert.equal(nodes(e.form()).find(n => n.props?.['aria-label'] === 'Rate 5 out of 5 stars').props['aria-pressed'], true);
});

test('edit review: empty/whitespace and oversized comments disable save and fail handler validation', async () => {
  const e = editingSetup(); const raw = e.b.data.get(key); e.start();
  for (const comment of ['', ' \n\t ', 'x'.repeat(1001)]) {
    e.setComment(comment); assert.equal(e.button(e.form(), 'Save Changes').props.disabled, true);
    await e.save(); assert.equal(e.b.data.get(key), raw);
    assert.match(text(e.form()), /Choose a rating from 1 to 5/);
  }
  assert.equal(e.b.writes(), 0);
});

test('edit review: invalid ratings are rejected by the edit operation inside storage updates', async () => {
  const b = browser(); const original = review('first'); b.data.set(key, JSON.stringify([original]));
  const load = loader(); const store = reviewStore(load); const { applyReviewEdit } = load('lib/stored-data.ts');
  for (const rating of [0, 6, -1, 1.5, '5', null, NaN, Infinity]) {
    assert.equal(await store.update(current => applyReviewEdit(current, original, { rating, comment: 'Valid comment' })), false);
  }
  assert.deepEqual(JSON.parse(b.data.get(key)), [original]); assert.equal(b.writes(), 0);
});

test('edit review: failed save preserves original and draft, reports failure, and can retry', async () => {
  const e = editingSetup(); const raw = e.b.data.get(key); e.start(); e.setComment('Keep my draft'); e.setRating(2);
  e.b.failures.write = true; await e.save();
  assert.equal(e.b.data.get(key), raw); assert.match(text(e.form()), /Could not save reviews/);
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Keep my draft');
  assert.doesNotMatch(text(e.reviews.tree), /Review updated\./); assert.match(text(e.rating.tree), /4.0 \(2 reviews\)/);
  e.b.failures.write = false; await e.save();
  assert.equal(JSON.parse(e.b.data.get(key))[0].comment, 'Keep my draft'); assert.equal(e.form(), undefined);
});

test('edit review: deleted target fails safely and retains draft even when all saved reviews are gone', async () => {
  const e = editingSetup([review('first')]); e.start(); e.setComment('My draft');
  // Change storage without a UI refresh: exercise the stale submit handler too.
  e.b.data.set(key, '[]'); await e.save();
  assert.equal(e.b.data.get(key), '[]'); assert.equal(e.b.writes(), 0);
  assert.ok(e.form()); assert.match(text(e.form()), /deleted in another tab/);
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'My draft');
  assert.equal(e.button(e.form(), 'Save Changes').props.disabled, true);
  await e.button(e.form(), 'Load latest version').props.onClick(); e.reviews.render();
  assert.match(text(e.form()), /deleted in another tab/);
  e.button(e.form(), 'Cancel').props.onClick(); e.reviews.render();
  assert.equal(e.form(), undefined); assert.match(text(e.reviews.tree), /No reviews yet/);
});

test('edit review: stale update cannot overwrite newer edit; explicitly loading latest allows safe retry', async () => {
  const e = editingSetup(); e.start(); e.setComment('Old draft');
  const newer = { ...review('first'), comment: 'Newer tab edit', rating: 2 };
  e.b.data.set(key, JSON.stringify([newer, review('second', 3)])); await e.save();
  assert.equal(JSON.parse(e.b.data.get(key))[0].comment, 'Newer tab edit');
  assert.match(text(e.form()), /changed in another tab/);
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Old draft');
  await e.button(e.form(), 'Load latest version').props.onClick(); e.reviews.render();
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Newer tab edit');
  assert.equal(nodes(e.form()).find(n => n.props?.['aria-label'] === 'Rate 2 out of 5 stars').props['aria-pressed'], true);
  e.setComment('Reviewed the latest version'); await e.save();
  assert.deepEqual(JSON.parse(e.b.data.get(key))[0], { ...newer, comment: 'Reviewed the latest version' });
});

test('edit review: new/deleted/changed unrelated reviews are preserved when saving target', async () => {
  const e = editingSetup(); e.start(); e.setComment('Changed target');
  const latest = [review('new', 1), review('first')]; e.b.data.set(key, JSON.stringify(latest)); await e.save();
  assert.deepEqual(JSON.parse(e.b.data.get(key)), [latest[0], { ...latest[1], comment: 'Changed target' }]);
});

test('edit review: two concurrent edits to the same review serialize and reject the stale one', async () => {
  const b = browser(); const original = review('first'); b.data.set(key, JSON.stringify([original]));
  let tail = Promise.resolve();
  navigator.locks = { request(_name, fn) { const next = tail.then(fn); tail = next.catch(() => {}); return next; } };
  const load = loader(); const first = reviewStore(load), second = reviewStore(load);
  const { applyReviewEdit } = load('lib/stored-data.ts');
  const results = await Promise.all([
    first.update(current => applyReviewEdit(current, original, { rating: 1, comment: 'First save' })),
    second.update(current => applyReviewEdit(current, original, { rating: 2, comment: 'Stale save' })),
  ]);
  assert.deepEqual(results, [true, false]);
  assert.equal(JSON.parse(b.data.get(key))[0].comment, 'First save'); assert.equal(b.writes(), 1);
  assert.match(second.getSnapshot().error, /changed in another tab/);
});

test('edit review: corrupt saved data is never overwritten and loading latest leaves draft intact', async () => {
  const e = editingSetup(); e.start(); e.setComment('Keep draft');
  const corrupt = JSON.stringify([review('first'), null]); e.b.data.set(key, corrupt); await e.save();
  assert.equal(e.b.data.get(key), corrupt); assert.equal(e.b.writes(), 0); assert.match(text(e.form()), /left untouched/);
  await e.button(e.form(), 'Load latest version').props.onClick(); e.reviews.render();
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Keep draft'); assert.equal(e.b.data.get(key), corrupt);
});

test('edit review: live external changes display conflict without replacing the draft', () => {
  const e = editingSetup(); const store = e.h.load('lib/stores.ts').getReviewStore(101); let notifications = 0;
  const stop = store.subscribe(() => { notifications++; }); e.start(); e.setComment('Draft stays');
  e.b.data.set(key, JSON.stringify([{ ...review('first'), comment: 'Changed elsewhere' }])); e.b.fire('storage', key); e.reviews.render();
  assert.equal(notifications, 1); assert.match(text(e.form()), /changed in another tab/);
  assert.equal(nodes(e.form()).find(n => n.type === 'textarea').props.value, 'Draft stays');
  assert.equal(e.button(e.form(), 'Save Changes').props.disabled, true); stop();
});

for (const variant of ['default', 'featured']) {
test(`product card (${variant}): keeps product links, images, prices and wishlist behavior`, async () => {
  const b = browser(); const h = harness();
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  const product = h.load('data/products.ts').products[0];
  const card = h.mount(h.load('components/ProductCard.tsx').default, { product, variant });
  assert.ok(nodes(card.tree).some(n => n.props?.href === `/products/${product.id}`));
  assert.ok(nodes(card.tree).some(n => n.props?.src === product.image && n.props.alt.includes(product.name)));
  assert.match(text(card.tree), /590/);
  await nodes(card.tree).find(n => n.type === 'button').props.onClick();
  wishlist.render(); card.render();
  assert.equal(nodes(card.tree).find(n => n.type === 'button').props['aria-pressed'], true);
  assert.deepEqual(b.accountWishlist.ids, [product.id]);
  await nodes(card.tree).find(n => n.type === 'button').props.onClick();
  wishlist.render(); card.render();
  assert.equal(nodes(card.tree).find(n => n.type === 'button').props['aria-pressed'], false);
  assert.deepEqual(b.accountWishlist.ids, []);
});
}

test('refactor: shop search, categories, price sorting and reset still pass the correct products to cards', () => {
  browser(); let url = new URL('http://localhost/shop');
  const h = harness({ 'next/navigation': {
    useRouter: () => ({ push: next => { url = new URL(next, url); } }),
    useSearchParams: () => url.searchParams,
  } });
  const wrapper = h.mount(h.load('app/shop/page.tsx').default);
  const content = nodes(wrapper.tree).find(n => n.type === React.Suspense).props.children;
  const shop = h.mount(content.type);
  const ids = () => nodes(shop.tree).filter(n => n.props?.product).map(n => n.props.product.id);
  assert.deepEqual(ids(), [101, 102, 103, 104, 105, 106, 107]);
  nodes(shop.tree).find(n => n.type === 'input').props.onChange({ target: { value: 'torriden' } }); shop.render();
  assert.deepEqual(ids(), [103]);
  nodes(shop.tree).find(n => n.props?.children === 'Clear Filters').props.onClick(); shop.render();
  assert.equal(ids().length, 7);
  nodes(shop.tree).find(n => n.type === 'select').props.onChange({ target: { value: 'low-high' } }); shop.render();
  assert.deepEqual(ids(), [106, 104, 103, 105, 101, 102, 107]);
  nodes(shop.tree).find(n => n.type === 'button' && n.props.children === 'Sun Care').props.onClick(); shop.render();
  assert.deepEqual(ids(), [105]);
  assert.equal(nodes(shop.tree).find(n => n.type === 'button' && n.props.children === 'Sun Care').props['aria-pressed'], true);
});

test('refactor: homepage keeps its hero, category links and both product sections', () => {
  browser();
  const load = loader({ ...uiStubs, 'next/image': { default: ({ src, alt }) => React.createElement('img', { src, alt }) } });
  const HomePage = load('app/page.tsx').default;
  const { CartProvider } = load('context/CartContext.tsx');
  const { WishlistProvider } = load('context/WishlistContext.tsx');
  const html = renderToStaticMarkup(React.createElement(CartProvider, null,
    React.createElement(WishlistProvider, null, React.createElement(HomePage))));
  for (const heading of ['Featured Products', 'Explore the Collection', 'Shop by Category']) assert.ok(html.includes(heading));
  assert.ok(html.includes('/images/medicube-hero.jpg'));
  assert.ok(html.includes('/shop?category=Sun%20Care'));
  assert.equal((html.match(/href="\/products\/101"/g) ?? []).length, 2);
});

test('product information: all seven products have nonempty, trimmed descriptions', () => {
  const { products } = loader()('data/products.ts');
  assert.equal(products.length, 7);
  for (const product of products) {
    assert.equal(typeof product.description, 'string', `${product.name} needs a description`);
    assert.ok(product.description.trim().length > 0, `${product.name} has an empty description`);
    assert.equal(product.description, product.description.trim());
  }
});

test('product information: every details page displays its own description in a labelled section', async () => {
  const load = loader(uiStubs);
  const { products } = load('data/products.ts');
  const ProductDetailsPage = load('app/products/[id]/page.tsx').default;
  for (const product of products) {
    const tree = await resolveProductDetails(ProductDetailsPage, { params: Promise.resolve({ id: String(product.id) }) });
    const sections = nodes(tree).filter(n => n.type === 'section' && n.props['aria-labelledby'] === 'product-description-heading');
    assert.equal(sections.length, 1);
    const heading = nodes(sections[0]).find(n => n.type === 'h2');
    assert.equal(heading.props.id, sections[0].props['aria-labelledby']);
    assert.equal(text(heading), 'About this product');
    assert.equal(text(nodes(sections[0]).find(n => n.type === 'p')), product.description);
    assert.equal(text(nodes(tree).find(n => n.type === 'h1')), product.name);
  }
});

for (const emptyValue of ['', ' \t\n ']) {
  test(`checkout validation: rejects ${emptyValue ? 'whitespace-only' : 'empty'} required fields`, () => {
    const { validateCheckout } = loader()('lib/checkout-validation.ts');
    const customer = Object.fromEntries(Object.keys(validCustomer).map(field => [field, emptyValue]));
    const { errors, values } = validateCheckout(customer);
    assert.deepEqual(Object.keys(errors), Object.keys(validCustomer));
    assert.ok(Object.values(values).every(value => value === ''));
  });
}

for (const [field, invalidValues] of Object.entries({
  email: ['no-at-sign', 'a@b', 'a@@example.com', 'a b@example.com', 'a@b..com'],
  phone: ['abc1234567', '123', '+66+812345678', '1234567890123456', '0000000000', '---'],
  postalCode: ['!', 'ABCDE', '12/345', '1', '1234567890123'],
})) {
  test(`checkout validation: rejects invalid ${field}`, () => {
    const { validateCheckout } = loader()('lib/checkout-validation.ts');
    for (const value of invalidValues) {
      const { errors } = validateCheckout({ ...validCustomer, [field]: value });
      assert.deepEqual(Object.keys(errors), [field], value);
    }
  });
}

test('checkout validation: accepts international names, phone formats and postal codes and trims values', () => {
  const { validateCheckout } = loader()('lib/checkout-validation.ts');
  for (const customer of [
    validCustomer,
    { ...validCustomer, phone: '081-234-5678' },
    { fullName: "Zoë O’Connor", email: 'zoe+shop@example.co.uk', phone: '+44 (20) 7946 0958', address: '10 Example Street', city: 'London', postalCode: 'SW1A 1AA' },
    { fullName: '李', email: 'li@example.ca', phone: '001 416.555.0123', address: '10 Example Avenue', city: 'Toronto', postalCode: 'M5V 3L9' },
    { ...validCustomer, fullName: 'Sukarno', phone: '+1 (212) 555-0123', postalCode: '12345-6789' },
  ]) {
    const padded = Object.fromEntries(Object.entries(customer).map(([field, value]) => [field, `  ${value}  `]));
    const { errors, values } = validateCheckout(padded);
    assert.deepEqual(errors, {});
    assert.deepEqual(values, customer);
  }
});

test('checkout form: empty submit announces linked errors, focuses first invalid field and writes nothing', async () => {
  const e = await checkoutSetup({}); const writes = e.b.writes();
  await e.submit(); e.checkout.render();
  assert.equal(e.b.writes(), writes);
  assert.equal(e.b.data.has('seoulglow-orders'), false);
  assert.deepEqual(e.focused, ['[name="fullName"]']);
  for (const name of Object.keys(validCustomer)) {
    const input = e.field(name);
    assert.equal(input.props['aria-invalid'], true);
    const message = nodes(e.checkout.tree).find(n => n.props?.id === input.props['aria-describedby']);
    assert.equal(message.props.role, 'alert');
    assert.ok(text(message).length > 0);
    assert.ok(nodes(e.checkout.tree).some(n => n.type === 'label' && n.props.htmlFor === input.props.id));
  }
  assert.equal(nodes(e.checkout.tree).find(n => n.props?.type === 'submit').props.disabled, true);
});

test('checkout form: invalid email, phone and postal code each block submission', async () => {
  for (const [name, value] of [['email', 'invalid'], ['phone', '123'], ['postalCode', '?!']]) {
    const e = await checkoutSetup({ ...validCustomer, [name]: value }); const writes = e.b.writes();
    await e.submit(); e.checkout.render();
    assert.equal(e.b.writes(), writes);
    assert.equal(e.field(name).props['aria-invalid'], true);
    assert.deepEqual(e.focused, [`[name="${name}"]`]);
    assert.doesNotMatch(text(e.checkout.tree), /Demo Order Saved!/);
  }
});

test('checkout form: corrections clear errors, preserve history and save no personal information', async () => {
  const e = await checkoutSetup({}); e.b.data.set('seoulglow-orders', JSON.stringify([order]));
  await e.submit(); e.checkout.render();
  for (const [name, value] of Object.entries(validCustomer)) {
    e.setField(name, `  ${value}  `);
    assert.equal(e.field(name).props['aria-invalid'], false);
    assert.equal(e.field(name).props['aria-describedby'], undefined);
  }
  e.field('fullName').props.onBlur(); e.checkout.render();
  assert.equal(e.field('fullName').props.value, validCustomer.fullName);
  assert.equal(nodes(e.checkout.tree).find(n => n.props?.type === 'submit').props.disabled, false);
  await e.submit(); e.cart.render(); e.checkout.render();
  const saved = JSON.parse(e.b.data.get('seoulglow-orders'));
  assert.equal(saved.length, 2); assert.deepEqual(saved[1], order);
  assert.deepEqual(Object.keys(saved[0]).sort(), Object.keys(order).sort());
  assert.deepEqual(saved[0].items, [item, { id: 102, name: 'Madagascar Centella Ampoule, 100ml', price: 690, quantity: 1 }]);
  assert.equal(saved[0].totalItems, 3); assert.equal(saved[0].total, 1870);
  assert.deepEqual(e.cart.tree.props.value.cart, []);
  for (const value of Object.values(validCustomer)) assert.equal(e.b.data.get('seoulglow-orders').includes(value), false);
  assert.ok(text(e.checkout.tree).includes(`Thank you, ${validCustomer.fullName}!`));
});

test('checkout form: pending save disables controls and repeated or stale submissions cannot duplicate orders', async () => {
  const e = await checkoutSetup(); let release;
  navigator.locks = { async request(name, options, callback) {
    const write = callback ?? options;
    if (!release) await new Promise(resolve => { release = resolve; });
    return write({ name });
  } };
  const originalSubmit = nodes(e.checkout.tree).find(n => n.type === 'form').props.onSubmit;
  const pending = originalSubmit(e.event); e.checkout.render();
  const button = nodes(e.checkout.tree).find(n => n.props?.type === 'submit');
  assert.equal(button.props.disabled, true); assert.match(text(button), /Saving demo order/);
  for (const name of Object.keys(validCustomer)) assert.equal(e.field(name).props.disabled, true);
  await originalSubmit(e.event);
  assert.equal(e.b.data.has('seoulglow-orders'), false);
  release(); await pending; await originalSubmit(e.event);
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
});

test('checkout form: failed storage save retains entered values and allows a successful retry', async () => {
  const e = await checkoutSetup(); e.b.failures.key = 'seoulglow-orders';
  await e.submit(); e.checkout.render();
  for (const [name, value] of Object.entries(validCustomer)) assert.equal(e.field(name).props.value, value);
  assert.equal(nodes(e.checkout.tree).find(n => n.props?.type === 'submit').props.disabled, false);
  assert.match(text(e.checkout.tree), /Could not save orders/);
  e.b.failures.key = null; await e.submit(); e.cart.render(); e.checkout.render();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.deepEqual(e.cart.tree.props.value.cart, []);
  assert.match(text(e.checkout.tree), /Demo Order Saved!/);
});

test('checkout form: saved totals use the latest cart quantities rather than the rendered summary', async () => {
  const e = await checkoutSetup();
  await e.cart.tree.props.value.updateQuantity(101, 3);
  await e.submit();
  const saved = JSON.parse(e.b.data.get('seoulglow-orders'))[0];
  assert.equal(saved.items[0].quantity, 3);
  assert.equal(saved.totalItems, 4); assert.equal(saved.total, 2460);
});

test('UI accessibility: named navigation keeps shopping links and accurate cart/wishlist counts', async () => {
  browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  await cart.tree.props.value.addToCart(item, 2);
  await wishlist.tree.props.value.toggleWishlist(101);
  cart.render(); wishlist.render();
  const navbar = h.mount(h.load('components/Navbar.tsx').default);
  const navigation = nodes(navbar.tree).find(n => n.type === 'nav');
  assert.equal(navigation.props['aria-label'], 'Main navigation');
  const links = nodes(navigation).filter(n => n.props?.href);
  assert.deepEqual(links.map(n => n.props.href), ['/', '/shop', '/orders', '/wishlist', '/cart']);
  assert.equal(text(links.find(n => n.props.href === '/cart')).trim(), 'Cart2');
  assert.equal(text(links.find(n => n.props.href === '/wishlist')).trim(), 'Wishlist1');
});

test('UI accessibility: review rating group has a label and edit conflicts are linked to the textarea', () => {
  const e = editingSetup();
  const group = nodes(e.reviews.tree).find(n => n.props?.role === 'group');
  assert.equal(text(nodes(e.reviews.tree).find(n => n.props?.id === group.props['aria-labelledby'])), 'Your Rating');
  e.start();
  e.b.data.set(key, JSON.stringify([{ ...review('first'), comment: 'A newer edit' }]));
  e.reviews.render();
  const textarea = nodes(e.form()).find(n => n.type === 'textarea');
  const descriptions = textarea.props['aria-describedby'].split(' ').map(id => nodes(e.form()).find(n => n.props?.id === id));
  assert.equal(descriptions.length, 2);
  assert.ok(descriptions.every(Boolean));
  assert.match(text(descriptions[1]), /changed in another tab/);
  assert.equal(descriptions[1].props.role, 'alert');
  assert.equal(e.button(e.form(), 'Save Changes').props.disabled, true);
});

// Model exclusive locks by name, including the real API's ifAvailable/null
// behavior. Different loader instances below represent separate tab modules.
function exclusiveWebLocks() {
  const pending = new Map();
  navigator.locks = {
    request(name, options, callback) {
      const write = callback ?? options;
      if (options?.ifAvailable && pending.has(name)) {
        return Promise.resolve().then(() => write(null));
      }
      const work = (pending.get(name) ?? Promise.resolve()).then(() => write({ name }));
      const settled = work.then(() => {}, () => {});
      pending.set(name, settled);
      void settled.then(() => { if (pending.get(name) === settled) pending.delete(name); });
      return work;
    },
  };
}

function anotherCheckout(h) {
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const checkout = h.mount(h.load('app/checkout/page.tsx').default);
  for (const [name, value] of Object.entries(validCustomer)) {
    nodes(checkout.tree).find(n => n.props?.name === name).props.onChange({ target: { value } });
    checkout.render();
  }
  const event = { preventDefault() {} };
  // Keep the handler so tests can exercise a stale form after another tab saves.
  const handler = nodes(checkout.tree).find(n => n.type === 'form').props.onSubmit;
  return { cart, checkout, submit: () => handler(event) };
}

test('coordinated checkout: independent tabs cannot order the same cart concurrently', async () => {
  const e = await checkoutSetup();
  const other = anotherCheckout(harness());
  exclusiveWebLocks();
  await Promise.all([e.submit(), other.submit()]);
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.deepEqual(JSON.parse(e.b.data.get('seoulglow-cart')), []);
  other.checkout.render();
  assert.match(text(other.checkout.tree), /Another checkout is in progress/);
  await other.submit();
  other.cart.render(); other.checkout.render();
  assert.match(text(other.checkout.tree), /Check Order History if you checked out in another tab/);
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1, 'stale form cannot order an emptied cart');
});

test('coordinated checkout: cart-clear failure keeps confirmation and rejects overlapping tab', async () => {
  const e = await checkoutSetup();
  const other = anotherCheckout(harness());
  const originalCart = e.b.data.get('seoulglow-cart');
  exclusiveWebLocks();
  e.b.failures.key = 'seoulglow-cart';
  await Promise.all([e.submit(), other.submit()]);
  e.checkout.render(); other.checkout.render();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.equal(e.b.data.get('seoulglow-cart'), originalCart);
  assert.match(text(e.checkout.tree), /Demo Order Saved!/);
  assert.match(text(e.checkout.tree), /cart could not be cleared/);
  assert.match(text(other.checkout.tree), /Another checkout is in progress/);
});

test('coordinated checkout: failed order write releases locks and preserves cart for retry', async () => {
  const e = await checkoutSetup();
  const other = anotherCheckout(harness());
  const originalCart = e.b.data.get('seoulglow-cart');
  exclusiveWebLocks();
  e.b.failures.key = 'seoulglow-orders';
  await Promise.all([e.submit(), other.submit()]);
  assert.equal(e.b.data.has('seoulglow-orders'), false);
  assert.equal(e.b.data.get('seoulglow-cart'), originalCart);
  e.b.failures.key = null;
  await other.submit();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.deepEqual(JSON.parse(e.b.data.get('seoulglow-cart')), []);
});

test('coordinated checkout: rechecks storage after acquiring the checkout lock', async () => {
  const e = await checkoutSetup();
  exclusiveWebLocks();
  const request = navigator.locks.request;
  navigator.locks.request = (name, options, callback) => {
    if (name === 'seoulglow:checkout') {
      return request(name, options, lock => {
        // Another tab changed the cart before this request acquired the lock.
        e.b.data.set('seoulglow-cart', '[]');
        return callback(lock);
      });
    }
    return request(name, options, callback);
  };
  await e.submit(); e.checkout.render();
  assert.equal(e.b.data.has('seoulglow-orders'), false);
  assert.match(text(e.checkout.tree), /Your cart is empty/);
});

test('coordinated checkout: changed cart is preserved while the checkout lock is held', async () => {
  const e = await checkoutSetup();
  exclusiveWebLocks();
  const request = navigator.locks.request;
  navigator.locks.request = (name, options, callback) => {
    if (name === 'seoulglow:seoulglow-cart') {
      return request(name, async lock => {
        const changed = JSON.parse(e.b.data.get('seoulglow-cart'));
        changed[0].quantity++;
        e.b.data.set('seoulglow-cart', JSON.stringify(changed));
        return options(lock);
      });
    }
    return request(name, options, callback);
  };
  await e.submit(); e.checkout.render();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.equal(JSON.parse(e.b.data.get('seoulglow-cart'))[0].quantity, 3);
  assert.match(text(e.checkout.tree), /cart could not be cleared/);
});

test('coordinated checkout: no Web Locks still prevents overlapping same-tab instances and warns', async () => {
  const e = await checkoutSetup();
  const other = anotherCheckout(e.h);
  assert.equal(navigator.locks, undefined);
  await Promise.all([e.submit(), other.submit()]);
  e.checkout.render(); other.checkout.render();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
  assert.match(text(e.checkout.tree), /cannot coordinate checkout across tabs/);
  assert.match(text(other.checkout.tree), /Another checkout is in progress/);
});

test('coordinated checkout: rejected Web Lock request never silently falls back to an unsafe purchase', async () => {
  const e = await checkoutSetup();
  const originalCart = e.b.data.get('seoulglow-cart');
  navigator.locks = { request: async () => { throw Error('Lock access denied'); } };
  await e.submit(); e.checkout.render();
  assert.equal(e.b.data.has('seoulglow-orders'), false);
  assert.equal(e.b.data.get('seoulglow-cart'), originalCart);
  assert.match(text(e.checkout.tree), /Lock access denied/);
  exclusiveWebLocks();
  await e.submit();
  assert.equal(JSON.parse(e.b.data.get('seoulglow-orders')).length, 1);
});

test('Navbar: server and initial hydration snapshots match, including every link className', () => {
  const b = browser();
  b.data.set('seoulglow-cart', JSON.stringify([item]));
  b.data.set('seoulglow-wishlist', '[1,2]');
  function render(useServerSnapshot) {
    const overrides = useServerSnapshot ? {
      react: { ...React, useSyncExternalStore: (_subscribe, _getSnapshot, getServerSnapshot) => getServerSnapshot() },
    } : {};
    const load = loader({ ...uiStubs, ...overrides });
    const Cart = load('context/CartContext.tsx').CartProvider;
    const Wishlist = load('context/WishlistContext.tsx').WishlistProvider;
    const Navbar = load('components/Navbar.tsx').default;
    return renderToStaticMarkup(React.createElement(Cart, null,
      React.createElement(Wishlist, null, React.createElement(Navbar))));
  }
  const savedWindow = globalThis.window;
  delete globalThis.window;
  let serverHTML;
  try { serverHTML = render(false); } finally { globalThis.window = savedWindow; }
  const initialBrowserHTML = render(true);
  assert.equal(initialBrowserHTML, serverHTML);
  assert.equal([...serverHTML.matchAll(/<a\b[^>]*class="[^"]*"/g)].length, 6);
  assert.equal(b.writes(), 0);
});

test('Navbar: populated, empty, corrupt and unavailable storage never change link classNames', () => {
  const b = browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  const navbar = h.mount(h.load('components/Navbar.tsx').default);
  const links = () => nodes(navbar.tree).filter(n => n.props?.href).map(n => [n.props.href, n.props.className]);
  const expected = links();
  for (const [cartValue, wishlistValue, denied] of [
    [JSON.stringify([item]), '[1,2]', false], ['[]', '[]', false],
    ['{broken', 'null', false], ['[]', '[]', true],
  ]) {
    b.data.set('seoulglow-cart', cartValue); b.data.set('seoulglow-wishlist', wishlistValue);
    b.failures.read = denied;
    cart.render(); wishlist.render(); navbar.render();
    assert.deepEqual(links(), expected);
  }
  assert.equal(b.writes(), 0);
});

test('product gallery: default image stays first, extra local images are deduplicated and malformed data is ignored', () => {
  const { getGalleryImages } = loader(uiStubs)('components/ProductGallery.tsx');
  const first = '/products/first.png'; const second = '/products/second.png';
  assert.deepEqual(getGalleryImages(first, [second, first, ` ${second} `, null, 123, '', {},
    'https://example.com/image.png', '//example.com/image.png', '/\\example.com/image.png']), [first, second]);
  for (const bad of [undefined, null, {}, 'not-an-array', 123]) {
    assert.deepEqual(getGalleryImages(first, bad), [first]);
  }
  assert.deepEqual(getGalleryImages(undefined, [second]), [second]);
  assert.deepEqual(getGalleryImages('', [null, '', 'relative.png']), []);
});

test('product gallery: all seven single-image products keep their default image without redundant thumbnails', () => {
  const h = harness(); const Gallery = h.load('components/ProductGallery.tsx').default;
  const { products } = h.load('data/products.ts');
  for (const product of products) {
    const view = h.mount(Gallery, product);
    const images = nodes(view.tree).filter(n => n.type === 'img');
    const buttons = nodes(view.tree).filter(n => n.type === 'button');
    assert.equal(images[0].props.src, product.image);
    assert.ok(images[0].props.alt.includes(product.name));
    assert.equal(buttons.length, 0);
    assert.equal(images.length, 1);
    assert.equal(nodes(view.tree).some(n => n.type === 'figcaption'), false);
    // Photos may not be supplied yet; a failed request must show the existing fallback.
    images[0].props.onError(); view.render();
    assert.match(text(view.tree), /Image unavailable/);
  }
});

test('product gallery: clicking a thumbnail changes the main image, selected state and announcement', () => {
  const h = harness();
  const view = h.mount(h.load('components/ProductGallery.tsx').default, {
    name: 'Gallery fixture', image: '/products/front.png', images: ['/products/back.png'],
  });
  let buttons = nodes(view.tree).filter(n => n.type === 'button');
  buttons[1].props.onClick(); view.render();
  buttons = nodes(view.tree).filter(n => n.type === 'button');
  assert.equal(nodes(view.tree).find(n => n.type === 'img').props.src, '/products/back.png');
  assert.deepEqual(buttons.map(n => n.props['aria-pressed']), [false, true]);
  assert.match(buttons[1].props['aria-label'], /Show image 2 of 2 of Gallery fixture/);
  assert.equal(text(nodes(view.tree).find(n => n.type === 'figcaption')), 'Image 2 of 2');
  buttons[0].props.onClick(); view.render();
  assert.equal(nodes(view.tree).find(n => n.type === 'img').props.src, '/products/front.png');
});

test('product gallery: arrow keys wrap, Home/End select endpoints and focus follows selection', () => {
  const h = harness(); const focus = [];
  const view = h.mount(h.load('components/ProductGallery.tsx').default, {
    name: 'Gallery fixture', image: '/products/front.png', images: ['/products/back.png', '/products/detail.png'],
  });
  function press(index, key, expected) {
    const buttons = nodes(view.tree).filter(n => n.type === 'button');
    buttons.forEach((button, i) => button.props.ref({ focus: () => focus.push(i) }));
    let prevented = false;
    buttons[index].props.onKeyDown({ key, preventDefault() { prevented = true; } });
    view.render();
    assert.equal(prevented, true); assert.equal(focus.at(-1), expected);
    assert.equal(nodes(view.tree).filter(n => n.type === 'button')[expected].props['aria-pressed'], true);
  }
  press(0, 'ArrowLeft', 2); press(2, 'ArrowRight', 0);
  press(0, 'End', 2); press(2, 'Home', 0); press(0, 'ArrowRight', 1);
  const button = nodes(view.tree).find(n => n.type === 'button');
  button.props.onKeyDown({ key: 'Tab', preventDefault() { assert.fail('Tab should retain native behavior'); } });
});

test('product gallery: missing images and failed image loading show a safe placeholder', () => {
  const h = harness(); const Gallery = h.load('components/ProductGallery.tsx').default;
  const missing = h.mount(Gallery, { name: 'Missing fixture', image: null, images: {} });
  assert.match(text(missing.tree), /Image unavailable for Missing fixture/);
  assert.equal(nodes(missing.tree).some(n => n.type === 'img' || n.type === 'button'), false);
  const view = h.mount(Gallery, { name: 'Gallery fixture', image: '/products/front.png', images: ['/products/back.png'] });
  nodes(view.tree).find(n => n.type === 'img').props.onError(); view.render();
  assert.match(text(view.tree), /Image unavailable for Gallery fixture/);
  nodes(view.tree).filter(n => n.type === 'button')[1].props.onClick(); view.render();
  assert.equal(nodes(view.tree).find(n => n.type === 'img').props.src, '/products/back.png');
  assert.doesNotMatch(text(view.tree), /Image unavailable/);
});

test('product gallery: removing a selected optional image falls back to the default', () => {
  const h = harness();
  const props = { name: 'Gallery fixture', image: '/products/front.png', images: ['/products/back.png'] };
  const view = h.mount(h.load('components/ProductGallery.tsx').default, props);
  nodes(view.tree).filter(n => n.type === 'button')[1].props.onClick(); view.render();
  props.images = []; view.render();
  assert.equal(nodes(view.tree).find(n => n.type === 'img').props.src, props.image);
  assert.equal(nodes(view.tree).some(n => n.type === 'button'), false);
});

test('product gallery: server and initial browser render select the same default without storage access', () => {
  const b = browser();
  window.localStorage.getItem = () => { assert.fail('Gallery must not read localStorage'); };
  const load = loader({ ...uiStubs, 'next/image': { default: ({ src, alt, className }) => React.createElement('img', { src, alt, className }) } });
  const Gallery = load('components/ProductGallery.tsx').default;
  const props = { name: 'Gallery fixture', image: '/products/front.png', images: ['/products/back.png'] };
  const savedWindow = globalThis.window;
  delete globalThis.window;
  let serverHTML;
  try { serverHTML = renderToStaticMarkup(React.createElement(Gallery, props)); }
  finally { globalThis.window = savedWindow; }
  assert.equal(renderToStaticMarkup(React.createElement(Gallery, props)), serverHTML);
  assert.equal(b.writes(), 0);
});

test('product details: all routes pass unchanged product values to gallery and purchase controls', async () => {
  const load = loader(uiStubs);
  const { products } = load('data/products.ts');
  const page = load('app/products/[id]/page.tsx');
  const Gallery = load('components/ProductGallery.tsx').default;
  const Add = load('components/AddToCartButton.tsx').default;
  const Wishlist = load('components/WishlistButton.tsx').default;
  for (const product of products) {
    const tree = await resolveProductDetails(page.default, { params: Promise.resolve({ id: String(product.id) }) });
    const gallery = nodes(tree).find(n => n.type === Gallery);
    assert.equal(gallery.key, String(product.id), 'route changes reset gallery selection');
    assert.equal(gallery.props.image, product.image); assert.equal(gallery.props.images, product.images);
    assert.equal(gallery.props.name, product.name);
    assert.deepEqual(nodes(tree).find(n => n.type === Add).props.product, { id: product.id, name: product.name, price: product.price });
    assert.equal(nodes(tree).find(n => n.type === Wishlist).props.productId, product.id);
  }
});

test('product purchase controls: quantity minimum, add-to-cart guard and wishlist toggle still work', async () => {
  browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  const product = h.load('data/products.ts').products[0];
  const add = h.mount(h.load('components/AddToCartButton.tsx').default, { product });
  const control = label => nodes(add.tree).find(n => n.props?.['aria-label'] === label);
  assert.equal(control('Decrease quantity').props.disabled, true);
  control('Increase quantity').props.onClick(); add.render();
  const submit = nodes(add.tree).find(n => n.type === 'button' && text(n).includes('Add to Cart')).props.onClick;
  await Promise.all([submit(), submit()]); cart.render(); add.render();
  assert.equal(cart.tree.props.value.cart[0].quantity, 2);
  assert.match(text(add.tree), /2 item\(s\) added to cart/);
  const favorite = h.mount(h.load('components/WishlistButton.tsx').default, { productId: product.id, productName: product.name });
  await favorite.tree.props.onClick(); wishlist.render(); favorite.render();
  assert.equal(favorite.tree.props['aria-pressed'], true);
  await favorite.tree.props.onClick(); wishlist.render(); favorite.render();
  assert.equal(favorite.tree.props['aria-pressed'], false);
});

test('product details: native disclosure starts closed and contains only existing brand and category facts', async () => {
  const load = loader(uiStubs);
  const { products } = load('data/products.ts');
  const page = load('app/products/[id]/page.tsx').default;
  for (const product of products) {
    const tree = await resolveProductDetails(page, { params: Promise.resolve({ id: String(product.id) }) });
    const disclosure = nodes(tree).find(n => n.type === 'details');
    assert.ok(disclosure);
    assert.equal(disclosure.props.open, undefined);
    const summary = React.Children.toArray(disclosure.props.children)[0];
    assert.equal(summary.type, 'summary');
    assert.match(text(summary), /Product details/);
    assert.deepEqual(nodes(disclosure).filter(n => n.type === 'dt').map(text), ['Brand', 'Category']);
    assert.deepEqual(nodes(disclosure).filter(n => n.type === 'dd').map(text), [product.brand, product.category]);
  }
});

// Catalog replacement: new identities must never overwrite retired records.
const retiredItem = { id: 1, name: 'Juicy Lasting Tint', price: 390, quantity: 2 };
const historicalOrder = { ...order, orderId: 'SG-retired', items: [retiredItem], total: 780 };

test('catalog: exactly seven unique active products have the requested names, categories and demo prices', () => {
  const { products, featuredProducts, productCategories, PRODUCT_IMAGES, PRODUCT_IMAGE_PLACEHOLDER } = loader()('data/products.ts');
  assert.deepEqual(products.map(({ id, brand, name, category, price }) => [id, brand, name, category, price]), [
    [101, 'ANUA', 'Heartleaf 77 Soothing Toner, 250ml', 'Skincare', 590],
    [102, 'SKIN1004', 'Madagascar Centella Ampoule, 100ml', 'Skincare', 690],
    [103, 'Torriden', 'DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml', 'Skincare', 550],
    [104, 'ROUND LAB', '1025 Dokdo Cleanser, 150ml', 'Skincare', 490],
    [105, 'Isntree', 'Hyaluronic Acid Watery Sun Gel, 50ml', 'Sun Care', 550],
    [106, 'Peripera', 'Ink Mood Glowy Tint — #03 Rose In Mind', 'Makeup', 350],
    [107, 'dasique', 'Shadow Palette #01 Sugar Brownie', 'Makeup', 990],
  ]);
  assert.equal(new Set(products.map(p => p.id)).size, 7);
  assert.deepEqual(featuredProducts.map(p => p.id), [101, 103, 106, 107]);
  assert.deepEqual(productCategories, ['Skincare', 'Sun Care', 'Makeup']);
  for (const p of products) {
    assert.equal(p.image, PRODUCT_IMAGES[p.id]);
  }
  assert.match(fs.readFileSync(path.join(root, 'public', PRODUCT_IMAGE_PLACEHOLDER), 'utf8'), /Product photo unavailable/);
});

test('catalog: homepage renders the four curated products in the requested order', () => {
  const load = loader(uiStubs);
  const tree = load('app/page.tsx').default();
  const featured = nodes(tree).find(n => n.props?.['aria-labelledby'] === 'featured-heading');
  const liveSection = nodes(featured).find(n => n.props?.featured === true);
  const content = liveSection.type(liveSection.props);
  assert.deepEqual(nodes(content).filter(n => n.props?.product).map(n => n.props.product.id), [101, 103, 106, 107]);
});

test('catalog: reading retired cart, wishlist, orders and reviews does not rewrite any browser data', () => {
  const b = browser();
  b.data.set('seoulglow-cart', JSON.stringify([retiredItem]));
  b.data.set('seoulglow-wishlist', '[1,7]');
  b.data.set('seoulglow-orders', JSON.stringify([historicalOrder]));
  b.data.set('seoulglow-reviews-1', JSON.stringify([review('old-review')]));
  const before = [...b.data];
  const stores = loader()('lib/stores.ts');
  assert.deepEqual(stores.cartStore.getSnapshot().data, [retiredItem]);
  assert.equal(stores.cartStore.getSnapshot().error, null);
  assert.deepEqual(stores.wishlistStore.getSnapshot().data, [1, 7]);
  assert.deepEqual(stores.ordersStore.getSnapshot().data, [historicalOrder]);
  assert.equal(stores.getReviewStore(1).getSnapshot().data.length, 1);
  assert.equal(stores.getReviewStore(101).getSnapshot().data.length, 0);
  assert.deepEqual([...b.data], before);
  assert.equal(b.writes(), 0);
});

test('catalog: new cart and account wishlist additions preserve retired entries until explicit removal', async () => {
  const b = browser();
  b.accountWishlist.ids = [1];
  b.data.set('seoulglow-cart', JSON.stringify([retiredItem]));
  b.data.set('seoulglow-wishlist', '[1]');
  const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  assert.equal(await cart.tree.props.value.addToCart(item), true); cart.render();
  assert.equal(await wishlist.tree.props.value.toggleWishlist(101), true); wishlist.render();
  assert.deepEqual(JSON.parse(b.data.get('seoulglow-cart')), [retiredItem, { ...item, quantity: 1 }]);
  assert.deepEqual(b.accountWishlist.ids, [1, 101]);
  const cartPage = h.mount(h.load('app/cart/page.tsx').default);
  const wishlistPage = h.mount(h.load('app/wishlist/page.tsx').default);
  for (const page of [cartPage, wishlistPage]) {
    assert.match(text(page.tree), /Retired product/);
    assert.match(text(page.tree), /Juicy Lasting Tint/);
    assert.equal(nodes(page.tree).some(n => n.props?.href === '/products/1'), false);
  }
  assert.equal(nodes(cartPage.tree).some(n => n.props?.href === '/checkout'), false);
  await nodes(cartPage.tree).find(n => n.props?.['aria-label'] === 'Remove Juicy Lasting Tint from cart').props.onClick();
  await nodes(wishlistPage.tree).find(n => n.props?.['aria-label'] === 'Remove Juicy Lasting Tint from wishlist').props.onClick();
  assert.deepEqual(JSON.parse(b.data.get('seoulglow-cart')), [{ ...item, quantity: 1 }]);
  assert.deepEqual(b.accountWishlist.ids, [101]);
});

test('catalog: checkout rechecks retired entries inside its lock, preserves data, and can retry after removal', async () => {
  const e = await checkoutSetup();
  e.b.data.set('seoulglow-orders', JSON.stringify([historicalOrder]));
  const activeCart = JSON.parse(e.b.data.get('seoulglow-cart'));
  const mixedRaw = JSON.stringify([...activeCart, retiredItem]);
  navigator.locks = { request: async (name, options, callback) => {
    if (name === 'seoulglow:checkout') {
      e.b.data.set('seoulglow-cart', mixedRaw);
      return callback({ name });
    }
    return options({ name });
  } };
  const writes = e.b.writes();
  await e.submit(); e.checkout.render();
  assert.match(text(e.checkout.tree), /retired products/);
  assert.equal(e.b.writes(), writes);
  assert.equal(e.b.data.get('seoulglow-cart'), mixedRaw);
  assert.deepEqual(JSON.parse(e.b.data.get('seoulglow-orders')), [historicalOrder]);
  navigator.locks = undefined;
  await e.cart.tree.props.value.removeFromCart(1); e.cart.render(); e.checkout.render();
  await e.submit();
  const orders = JSON.parse(e.b.data.get('seoulglow-orders'));
  assert.deepEqual(orders[0].items, activeCart);
  assert.deepEqual(orders[1], historicalOrder);
});

test('catalog: retired products cannot be newly added and malformed old snapshots remain protected', async () => {
  const b = browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  assert.equal(await cart.tree.props.value.addToCart(retiredItem), false);
  assert.equal(await wishlist.tree.props.value.toggleWishlist(1), false);
  assert.equal(b.writes(), 0);
  const raw = JSON.stringify([{ ...retiredItem, price: 1 }]);
  b.data.set('seoulglow-cart', raw);
  assert.equal(await cart.tree.props.value.addToCart(item), false);
  assert.equal(b.data.get('seoulglow-cart'), raw);
});

test('catalog: new reviews and historical order rendering never borrow current product identities', async () => {
  const b = browser(); const h = harness();
  const oldReviews = JSON.stringify([review('legacy-review')]);
  b.data.set('seoulglow-reviews-1', oldReviews);
  b.data.set('seoulglow-orders', JSON.stringify([historicalOrder]));
  const stores = h.load('lib/stores.ts');
  await stores.getReviewStore(101).update(() => [review('new-review', 4)]);
  assert.equal(b.data.get('seoulglow-reviews-1'), oldReviews);
  assert.deepEqual(stores.getReviewStore(101).getSnapshot().data, [review('new-review', 4)]);
  const history = h.mount(h.load('app/orders/page.tsx').default);
  assert.match(text(history.tree), /Juicy Lasting Tint/);
  assert.match(text(history.tree), /780/);
  assert.doesNotMatch(text(history.tree), /Heartleaf/);
});

test('catalog: all seven active routes and related collections use new IDs; retired routes never alias them', async () => {
  const load = loader(uiStubs);
  const { products } = load('data/products.ts');
  const page = load('app/products/[id]/page.tsx');
  const Related = load('components/RelatedProducts.tsx').default;
  assert.equal(page.generateStaticParams, undefined);
  for (const product of products) {
    const tree = await resolveProductDetails(page.default, { params: Promise.resolve({ id: String(product.id) }) });
    assert.equal(text(nodes(tree).find(n => n.type === 'h1')), product.name);
    const related = nodes(Related({ products, currentProductId: product.id, category: product.category })).filter(n => n.props?.product).map(n => n.props.product.id);
    assert.equal(related.length, 4);
    assert.ok(related.every(id => id >= 101 && id <= 107 && id !== product.id));
  }
  for (let id = 1; id <= 7; id++) {
    await assert.rejects(resolveProductDetails(page.default, { params: Promise.resolve({ id: String(id) }) }), /NOT_FOUND/);
  }
});

const expectedPhotoFiles = [
  'anua.jpeg',
  'cen.jpeg',
  'torriden.jpeg',
  'roung.jpeg',
  'isntree.jpeg',
  'ink.jpeg',
  'sugar.jpeg',
];

test('image preparation: each active product requests its exact advertised photo on cards and in the gallery', () => {
  const h = harness({ '@/context/WishlistContext': { useWishlist: () => ({ isLoaded: true, isInWishlist: () => false }) } });
  const { products } = h.load('data/products.ts');
  for (const [index, product] of products.entries()) {
    assert.equal(product.image, `/products/${expectedPhotoFiles[index]}`);
    const file = fs.readFileSync(path.join(root, 'public', product.image));
    assert.deepEqual([...file.subarray(0, 3)], [0xff, 0xd8, 0xff], 'supplied photo must exist and be JPEG');
    const gallery = h.mount(h.load('components/ProductGallery.tsx').default, product);
    assert.equal(nodes(gallery.tree).find(n => n.type === 'img').props.src, product.image);
    for (const variant of ['featured', 'default']) {
      const card = h.mount(h.load('components/ProductCard.tsx').default, { product, variant });
      const photo = nodes(card.tree).find(n => n.type === 'img');
      assert.equal(photo.props.src, product.image);
      assert.equal(photo.props.alt, product.name);
    }
  }
});

test('image preparation: missing card photos fall back independently, and a new mount retries the supplied file', () => {
  const h = harness({ '@/context/WishlistContext': { useWishlist: () => ({ isLoaded: true, isInWishlist: () => false }) } });
  const { products, PRODUCT_IMAGE_PLACEHOLDER } = h.load('data/products.ts');
  const Card = h.load('components/ProductCard.tsx').default;
  for (const variant of ['featured', 'default']) {
    const first = h.mount(Card, { product: products[0], variant });
    const second = h.mount(Card, { product: products[1], variant });
    nodes(first.tree).find(n => n.type === 'img').props.onError(); first.render();
    const fallback = nodes(first.tree).find(n => n.type === 'img');
    assert.equal(fallback.props.src, PRODUCT_IMAGE_PLACEHOLDER);
    assert.match(fallback.props.alt, /Product photo unavailable/);
    assert.equal(nodes(second.tree).find(n => n.type === 'img').props.src, products[1].image);
    const reloaded = h.mount(Card, { product: products[0], variant });
    assert.equal(nodes(reloaded.tree).find(n => n.type === 'img').props.src, products[0].image);
  }
});

test('image preparation: failed gallery thumbnails show a safe fallback and other views remain selectable', () => {
  const h = harness();
  const view = h.mount(h.load('components/ProductGallery.tsx').default, {
    name: 'Gallery fixture', image: '/products/front.jpg', images: ['/products/back.jpg'],
  });
  const buttons = () => nodes(view.tree).filter(n => n.type === 'button');
  nodes(buttons()[1]).find(n => n.type === 'img').props.onError(); view.render();
  assert.equal(nodes(buttons()[1]).some(n => n.type === 'img'), false);
  buttons()[1].props.onClick(); view.render();
  assert.match(text(view.tree), /Image unavailable/);
  buttons()[0].props.onClick(); view.render();
  assert.equal(nodes(view.tree).find(n => n.type === 'img').props.src, '/products/front.jpg');
});

test('image preparation: Torriden uses a concise card heading without changing its saved or detail-page name', async () => {
  const h = harness({ '@/context/WishlistContext': { useWishlist: () => ({ isLoaded: true, isInWishlist: () => false }) } });
  const product = h.load('data/products.ts').products.find(p => p.id === 103);
  for (const variant of ['featured', 'default']) {
    const card = h.mount(h.load('components/ProductCard.tsx').default, { product, variant });
    const heading = nodes(card.tree).find(n => n.type === 'h3');
    assert.equal(text(heading), 'DIVE-IN Serum, 50ml');
    assert.equal(heading.props['aria-label'], product.name);
    assert.equal(heading.props.title, product.name);
  }
  const page = await resolveProductDetails(h.load('app/products/[id]/page.tsx').default, { params: Promise.resolve({ id: '103' }) });
  assert.equal(text(nodes(page).find(n => n.type === 'h1')), 'DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml');
  assert.equal(nodes(page).find(n => n.props?.product?.id === 103).props.product.name, product.name);
});

test('image preparation: a missing cart photo preserves the cart and shows the placeholder', async () => {
  const b = browser(); const h = harness();
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  await cart.tree.props.value.addToCart(item); cart.render();
  const raw = b.data.get('seoulglow-cart'); const writes = b.writes();
  const page = h.mount(h.load('app/cart/page.tsx').default);
  nodes(page.tree).find(n => n.type === 'img').props.onError(); page.render();
  const photo = nodes(page.tree).find(n => n.type === 'img');
  assert.equal(photo.props.src, h.load('data/products.ts').PRODUCT_IMAGE_PLACEHOLDER);
  assert.match(photo.props.alt, /Product photo unavailable/);
  assert.equal(b.data.get('seoulglow-cart'), raw);
  assert.equal(b.writes(), writes);
});


test('product streaming: shared shell renders without reading params; only the suspended child awaits them', async () => {
  const load = loader({ ...uiStubs, '@/components/Navbar': { default: 'Navbar' } });
  const Page = load('app/products/[id]/page.tsx').default;
  let reads = 0;
  let resolveParams;
  const pending = new Promise(resolve => { resolveParams = resolve; });
  const params = { then(resolve, reject) { reads++; return pending.then(resolve, reject); } };
  const shell = Page({ params });
  assert.equal(shell.type, 'main', 'the page must return its shell synchronously');
  assert.equal(reads, 0, 'the shell must not read URL data');
  const container = nodes(shell).find(n => n.props?.className?.includes('max-w-7xl'));
  assert.ok(nodes(shell).some(n => n.type === 'Navbar'));
  const back = nodes(container).find(n => n.type === 'a' && n.props.href === '/shop');
  assert.ok(back);
  const boundaries = nodes(shell).filter(n => n.type === React.Suspense);
  assert.equal(boundaries.length, 1);
  const boundary = boundaries[0];
  assert.ok(!nodes(boundary).includes(back), 'Back to Shop stays outside the streaming region');
  const child = boundary.props.children;
  assert.equal(child.props.params, params, 'pass the original unresolved promise through');
  const fallback = boundary.props.fallback;
  const skeleton = fallback.type(fallback.props);
  assert.equal(skeleton.props.role, 'status');
  assert.match(text(skeleton), /Loading product details/);
  assert.equal(nodes(skeleton).some(n => ['button', 'input', 'a', 'img'].includes(n.type)), false);
  let settled = false;
  const content = child.type(child.props).then(tree => { settled = true; return tree; });
  await Promise.resolve();
  assert.equal(reads, 1);
  assert.equal(settled, false, 'the product child waits while the shared shell is available');
  resolveParams({ id: '103' });
  const tree = await content;
  assert.equal(text(nodes(tree).find(n => n.type === 'h1')), 'DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml');
  await assert.rejects(resolveProductDetails(Page, { params: Promise.resolve({ id: 'invalid' }) }), /NOT_FOUND/);
});

// Live-catalog integration uses a mutable database fixture, never the remote DB.
function liveCatalogFixture() {
  let products = [{ id: 108, name: 'New admin toner', brand: 'Demo brand', category: 'New category', description: 'Created through admin', price: 19.99, image: '/products/image-unavailable.svg', images: [], featuredRank: null }];
  let unavailable = false;
  const read = async () => { if (unavailable) throw Error('Catalog unavailable'); return products; };
  const h = harness({
    '@/lib/catalog/client': { fetchActiveProducts: read },
    '@/lib/catalog/server': { readActiveProducts: read },
    '@/lib/catalog/use-catalog': { useCatalog: () => ({ products, loading: false, error: unavailable ? 'Catalog unavailable' : null, reload: read }) },
  });
  return { h, product: products[0], change: next => { products = next; }, fail: value => { unavailable = value; } };
}

test('live flow: newly created database ID opens, saves to wishlist/cart, updates quantity and becomes a local demo order', async () => {
  const b = browser(); const live = liveCatalogFixture(); const h = live.h;
  const details = await resolveProductDetails(h.load('app/products/[id]/page.tsx').default, {params:Promise.resolve({id:'108'})});
  assert.equal(text(nodes(details).find(n => n.type === 'h1')),live.product.name);
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  assert.equal(await cart.tree.props.value.addToCart(live.product),true); cart.render();
  assert.equal(await wishlist.tree.props.value.toggleWishlist(108),true); wishlist.render();
  assert.deepEqual(b.accountWishlist.ids,[108]);
  assert.equal(await cart.tree.props.value.updateQuantity(108,3),true); cart.render();
  const checkout = h.mount(h.load('app/checkout/page.tsx').default);
  for (const [name,value] of Object.entries(validCustomer)) {
    nodes(checkout.tree).find(n => n.props?.name === name).props.onChange({target:{value}}); checkout.render();
  }
  await nodes(checkout.tree).find(n => n.type === 'form').props.onSubmit({preventDefault(){}});
  const saved = JSON.parse(b.data.get('seoulglow-orders'))[0];
  assert.equal(saved.total,59.97); assert.equal(saved.items[0].id,108); assert.equal(saved.items[0].quantity,3);
  assert.deepEqual(JSON.parse(b.data.get('seoulglow-cart')),[]);
});

test('live flow: retirement hides details and wishlist cards, blocks checkout and preserves saved browser data', async () => {
  const b = browser(); const live = liveCatalogFixture(); const h = live.h;
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  await cart.tree.props.value.addToCart(live.product); cart.render();
  await wishlist.tree.props.value.toggleWishlist(108); wishlist.render();
  const before = [...b.data]; live.change([]);
  await assert.rejects(resolveProductDetails(h.load('app/products/[id]/page.tsx').default,{params:Promise.resolve({id:'108'})}), /NOT_FOUND/);
  const page = h.mount(h.load('app/cart/page.tsx').default);
  assert.equal(nodes(page.tree).some(n => n.props?.href === '/checkout'),false);
  const favorites = h.mount(h.load('app/wishlist/page.tsx').default);
  assert.equal(nodes(favorites.tree).some(n => n.props?.product),false);
  const checkout = anotherCheckout(h);
  await checkout.submit(); checkout.checkout.render();
  assert.match(text(checkout.checkout.tree),/retired products/);
  assert.deepEqual([...b.data],before);
  assert.equal(await wishlist.tree.props.value.removeFromWishlist(108),true);
});

test('live flow: changed prices require explicit cart acceptance and network failure cannot save an order', async () => {
  const b = browser(); const live = liveCatalogFixture(); const h = live.h;
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  await cart.tree.props.value.addToCart(live.product); cart.render();
  const checkout = anotherCheckout(h); const original = b.data.get('seoulglow-cart');
  live.change([{...live.product,price:21.99}]);
  await checkout.submit(); checkout.checkout.render();
  assert.match(text(checkout.checkout.tree),/prices have changed/);
  assert.equal(b.data.get('seoulglow-cart'),original); assert.equal(b.data.has('seoulglow-orders'),false);
  assert.equal(await cart.tree.props.value.acceptCurrentDetails(),true); cart.render();
  assert.equal(JSON.parse(b.data.get('seoulglow-cart'))[0].price,21.99);
  live.fail(true);
  await checkout.submit(); checkout.checkout.render();
  assert.equal(b.data.has('seoulglow-orders'),false); assert.match(text(checkout.checkout.tree),/Catalog unavailable/);
  live.fail(false); await checkout.submit();
  assert.equal(JSON.parse(b.data.get('seoulglow-orders'))[0].total,21.99);
});

test('live flow: unavailable catalog rejects new cart and wishlist additions without rewriting existing data', async () => {
  const b = browser(); const live = liveCatalogFixture(); const h = live.h;
  b.data.set('seoulglow-cart',JSON.stringify([retiredItem])); b.data.set('seoulglow-wishlist','[1]');
  const before = [...b.data]; live.fail(true);
  const cart = h.mount(h.load('context/CartContext.tsx').CartProvider);
  const wishlist = h.mount(h.load('context/WishlistContext.tsx').WishlistProvider);
  assert.equal(await cart.tree.props.value.addToCart(live.product),false);
  assert.equal(await wishlist.tree.props.value.toggleWishlist(108),false);
  assert.deepEqual([...b.data],before); assert.equal(b.writes(),0);
});
