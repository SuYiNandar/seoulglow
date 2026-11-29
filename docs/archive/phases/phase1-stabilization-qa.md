# Phase 1 stabilization and browser QA

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

## Scope and Git protection

Only local demo checkout coordination, regression tests, ignore rules, and documentation changed. No dependencies, database, authentication, admin features, deployment, commits, or pushes were added. Existing storage keys, order formats, validation, and design are retained. Tests use in-memory storage; normal browser data is not accessed.

At the start, README.md, app/globals.css, app/layout.tsx, app/page.tsx, and package.json already had tracked changes. Important untracked files included all shopping route folders, components, contexts, data, lib, tests, docs, and public product/category images. These remain unstaged; review them when you eventually prepare your own commit.

The existing .gitignore covers node_modules, .env files, PEM files, Next.js output, build/coverage output, logs, and TypeScript generated files. Added *.key, .aws/, and .npmrc for common private keys and credential-bearing local configuration. Ignore rules cannot detect arbitrary secrets or untrack previously committed files. No credential file contents were read.

## Checkout behavior

Before: two checkout components could read the same cart, save two orders under separate per-key locks, then attempt to clear the cart.

After: the full read/save/conditional-clear operation runs under one named Web Lock. A competing checkout receives an explanatory error without writing. The current cart is read after coordination is acquired. Existing field validation runs first. Failed order saving leaves the cart intact. Failed clearing or a cart change leaves the saved order confirmed and displays a warning.

The request uses ifAvailable so a competing checkout does not queue behind an order whose cart may fail to clear. The lock is released when the operation settles. The same-tab guard is reset in finally, including after failures.

When Web Locks are absent, only same-tab coordination is available; checkout displays that limitation. When a supported lock request is denied, no fallback purchase occurs. Separate localStorage writes are not a transaction: crashes, reloads after a failed clear, old application tabs, or manually modified storage remain limitations. Check history before retrying; matching product contents alone cannot distinguish an accidental duplicate from an intentional repeat purchase.

## Navbar className investigation

Every Navbar Link className is a fixed string. There are no viewport, pathname, theme, random, date, or browser-storage branches that select link classes. Responsive Tailwind classes change CSS presentation, not the className string rendered by React. The root layout has fixed classes as well.

Cart/wishlist data uses useSyncExternalStore with a stable empty/loading server snapshot. Badge contents update after initial hydration, but link classes remain unchanged. Regression tests compare server output with the initial-browser snapshot contract and exercise populated, empty, corrupt, and denied-storage states. They stub next/link and do not perform browser DOM hydration or test framework bundling.

No supported className defect was found in the current source, so Navbar and its styles were not modified. Do not describe the earlier className mismatch as proven to be a badge problem. Stale development assets, an old tab/server, or browser DOM modification are possibilities to investigate, not confirmed causes. No warning suppression or SSR disabling was added.

## Mac browser checks

1. In Terminal, run `cd ./seoulglow`, then `npm run dev -- --hostname 127.0.0.1 --port 3100`. Use the normal Turbopack configuration; this project has a Turbopack-specific Tailwind loader. If the port is occupied, choose another unused port and use it consistently.
2. In Chrome, use a Guest profile and open http://127.0.0.1:3100. All test tabs must share this profile and exact origin. Do not clear your normal profile's storage. Open DevTools with Command-Option-I and keep Console open. Reload all test tabs after source updates.
3. Check the homepage, shop search, category links, both price sorts, product details, cart add/change/remove, and wishlist add/remove. Use dummy customer details such as Demo Student, demo@example.com, +66 81 234 5678, 12 Demo Street, Bangkok, 10200.
4. Add a product and a wishlist item, then hard-reload with Command-Shift-R. Expect correct counts after loading and no hydration warnings. Repeat on Home, Shop, Cart, Checkout, Orders, and a product page, with empty and populated test data.
5. If a className mismatch appears, copy the full React error including expected/actual classes and component stack. Record URL, width, and whether it happened after an edit or a fresh load. In DevTools Network, inspect the document Response and compare the affected anchor's class attribute with Elements. Check the exact source string in components/Navbar.tsx. Compare a fresh Guest window with the affected profile to isolate extensions. Restart only the dev server you launched and hard-reload; do not delete localStorage. Also compare with a production build as described below.
6. Submit invalid/empty checkout fields; expect linked errors and focus on the first invalid field. Correct the fields, submit twice quickly, and expect one order, one confirmation, and an empty cart. Reload Orders and verify its total.
7. For a deterministic two-tab overlap test, fill valid checkout forms in tabs A and B with the same cart. In tab A's Console, hold the order-storage lock using the snippet below. Submit in A; it should show Saving. Submit in B; it should report another checkout in progress. Release the lock in A, then verify exactly one new order and an empty cart. The snippet coordinates locks only; it does not modify storage.

```js
navigator.locks.request('seoulglow:seoulglow-orders', async () => {
  console.log('Order storage lock held; submit checkout in A, then B.');
  await new Promise(resolve => { window.releaseOrderSave = resolve; });
});
```

After submitting in both tabs, run this separately in tab A:

```js
window.releaseOrderSave();
```

8. For changed-cart preservation, repeat the held-lock setup. While A is Saving, change a quantity in B's Cart page. Release the lock in A. Expect an order for A's captured items, a warning, and the changed cart retained. Inspect history before any retry.
9. To test a write failure in a Guest tab, hold the order-storage lock as above, submit checkout, then install the temporary failure below in that tab before releasing. Use seoulglow-orders for an order-save failure or seoulglow-cart for a cart-clear failure. Restore immediately after the result. For an order-save failure, expect no order and the unchanged cart, then successful retry after restoring. For a clear failure, expect a saved order, confirmation, unchanged cart, and warning; inspect history before another purchase.

```js
window.originalSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
  if (key === 'seoulglow-orders') {
    throw new DOMException('QA simulated storage failure', 'QuotaExceededError');
  }
  return window.originalSetItem.call(this, key, value);
};
window.releaseOrderSave();
```

After checking the result, run this separately to restore storage (a page reload also removes the patch):

```js
Storage.prototype.setItem = window.originalSetItem;
delete window.originalSetItem;
```

10. To check the unsupported-browser warning in a Guest tab, run `Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })`, then place one demo order. Expect a warning that checkout cannot coordinate across tabs. Reload to restore normal API behavior. Do not use multiple checkout tabs in this mode.
11. Create, edit, cancel editing, and delete reviews. Check ratings update. Start editing in A, save a newer edit in B, and verify A reports a conflict without losing its draft or overwriting B. Check 375, 390, 768, 1024, and 1440px widths, keyboard navigation, visible focus, and 200% zoom using the existing docs/phase3a-qa.md checklist.
12. Stop your dev server with Control-C. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`. If the build succeeds, run `npm run start -- --hostname 127.0.0.1 --port 3100` and repeat hydration and checkout checks against production. If any step fails, retain the exact output; do not report browser/build verification as passed.

## Automated verification

Executed for this implementation:

| Check | Actual result |
| --- | --- |
| npm test | 58 passed, 0 failed: the original 49 plus nine new regressions |
| npm run typecheck | Passed |
| npm run lint | Passed |
| git diff --check | Passed |
| npm run build | Failed because the environment denied a Turbopack CSS worker's port binding: Operation not permitted (os error 1) |
| Local dev server on 127.0.0.1:3100 | Failed with listen EPERM |
| Real-browser hydration, responsive, keyboard and two-tab QA | Not performed; server startup was blocked |

Browser checks above remain distinct from simulated handler and snapshot tests. A successful production build is still outstanding; the environmental failure does not establish that the application can or cannot build elsewhere.

API references: [Web Locks request and ifAvailable](https://developer.mozilla.org/en-US/docs/Web/API/LockManager/request), [React server snapshots during hydration](https://react.dev/reference/react/useSyncExternalStore).
