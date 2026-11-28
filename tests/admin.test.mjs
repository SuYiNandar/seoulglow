import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");

function loader() {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const loadedModule = { exports: {} };
    cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText;
    const localRequire = (name) => {
      if (name.startsWith("@/") || name.startsWith(".")) {
        const base = name.startsWith("@/")
          ? path.join(root, name.slice(2))
          : path.resolve(path.dirname(file), name);
        const target = [base, `${base}.ts`, `${base}.tsx`].find(
          (candidate) =>
            fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
        );
        if (!target) throw Error(`Cannot resolve ${name}`);
        return load(target);
      }
      return require(name);
    };
    new Function("require", "module", "exports", code)(
      localRequire,
      loadedModule,
      loadedModule.exports,
    );
    return loadedModule.exports;
  }
  return load;
}

function walk(relativePath) {
  const target = path.join(root, relativePath);
  if (!fs.existsSync(target)) return [];
  if (fs.statSync(target).isFile()) return [target];
  return fs
    .readdirSync(target)
    .flatMap((entry) => walk(path.join(relativePath, entry)));
}

const load = loader();
const adminData = load("data/admin-demo.ts");
const admin = load("lib/admin-demo.ts");
const catalog = load("data/products.ts");
const retired = load("data/retired-products.ts");
const now = "2026-11-17T12:00:00.000Z";

test("admin seed mirrors catalog identities without duplicating products", () => {
  const products = adminData.adminDemoProducts;
  assert.equal(products.length, 14);
  assert.equal(new Set(products.map((product) => product.id)).size, 14);

  const active = products.filter((product) => product.status === "active");
  const retiredProducts = products.filter(
    (product) => product.status === "retired",
  );
  assert.deepEqual(
    active.map((product) => product.id).sort((a, b) => a - b),
    catalog.products.map((product) => product.id),
  );
  assert.deepEqual(
    retiredProducts.map((product) => product.id).sort((a, b) => a - b),
    retired.retiredProducts.map((product) => product.id),
  );

  for (const product of catalog.products) {
    const adminProduct = products.find((item) => item.id === product.id);
    assert.equal(adminProduct.priceSatang, Math.round(product.price * 100));
    assert.equal(adminProduct.name, product.name);
  }
  for (const product of retired.retiredProducts) {
    const adminProduct = products.find((item) => item.id === product.id);
    assert.equal(adminProduct.priceSatang, Math.round(product.price * 100));
    assert.equal(adminProduct.name, product.name);
    assert.equal(adminProduct.image, catalog.PRODUCT_IMAGE_PLACEHOLDER);
  }
  assert.deepEqual(adminData.adminDemoProductCategories, [
    "Makeup",
    "Skincare",
    "Sun Care",
  ]);
});

test("admin orders and reviews are internally consistent fictional records", () => {
  const customers = adminData.adminDemoCustomers;
  const orders = adminData.adminDemoOrders;
  const reviews = adminData.adminDemoReviews;

  assert.equal(customers.length, 7);
  assert.equal(orders.length, 7);
  assert.equal(reviews.length, 6);
  for (const customer of customers) {
    assert.match(customer.email, /@example\.invalid$/);
    assert.deepEqual(Object.keys(customer).sort(), [
      "email",
      "id",
      "joinedAt",
      "name",
      "status",
    ]);
  }

  for (const order of orders) {
    assert.ok(customers.some((customer) => customer.id === order.customerId));
    assert.equal(
      order.items.reduce((total, item) => total + item.lineTotalSatang, 0),
      order.subtotalSatang,
    );
    assert.equal(
      order.items.reduce((total, item) => total + item.quantity, 0),
      order.totalItems,
    );
    assert.equal(
      order.subtotalSatang + order.shippingSatang,
      order.totalSatang,
    );
    for (const item of order.items) {
      assert.equal(
        item.lineTotalSatang,
        item.unitPriceSatang * item.quantity,
      );
      assert.ok(item.quantity > 0);
    }
  }

  for (const review of reviews) {
    assert.ok(Number.isInteger(review.rating));
    assert.ok(review.rating >= 1 && review.rating <= 5);
    assert.ok(
      adminData.adminDemoProducts.some(
        (product) => product.id === review.productId,
      ),
    );
  }
});

test("dashboard metrics match the isolated demo records", () => {
  const metrics = admin.getAdminDashboardMetrics(
    adminData.adminDemoProducts,
    adminData.adminDemoOrders,
    adminData.adminDemoCustomers,
    adminData.adminDemoReviews,
  );

  assert.equal(metrics.revenueSatang, 810000);
  assert.equal(metrics.averageOrderSatang, 135000);
  assert.equal(metrics.orderCount, 7);
  assert.equal(metrics.activeOrderCount, 6);
  assert.equal(metrics.pendingOrderCount, 1);
  assert.equal(metrics.deliveredOrderCount, 3);
  assert.equal(metrics.cancelledOrderCount, 1);
  assert.equal(metrics.customerCount, 7);
  assert.equal(metrics.activeCustomerCount, 6);
  assert.equal(metrics.productCount, 14);
  assert.equal(metrics.activeProductCount, 7);
  assert.equal(metrics.draftProductCount, 0);
  assert.equal(metrics.retiredProductCount, 7);
  assert.equal(metrics.reviewCount, 6);
  assert.equal(metrics.hiddenReviewCount, 1);
  assert.equal(metrics.averageRating, 3.8);
  assert.deepEqual(metrics.statusCounts, {
    pending: 1,
    confirmed: 1,
    shipped: 1,
    delivered: 3,
    cancelled: 1,
  });
  assert.equal(metrics.topProducts[0].productId, 101);
  assert.equal(metrics.topProducts[0].quantity, 3);
  assert.equal(metrics.topProducts[0].revenueSatang, 177000);
});

test("formatters are deterministic and money remains in integer satang", () => {
  assert.equal(admin.formatSatang(810000), "฿8,100");
  assert.equal(admin.formatSatang(12345), "฿123.45");
  assert.equal(admin.formatAdminPriceInput(59000), "590");
  assert.equal(admin.formatAdminPriceInput(59050), "590.50");
  assert.equal(admin.formatAdminDate("2026-11-12T10:24:00.000Z"), "Nov 12, 2026");
  assert.equal(admin.formatAdminDate("invalid"), "Unknown date");
  assert.match(
    admin.formatAdminDateTime("2026-11-12T10:24:00.000Z"),
    /Nov 12, 2026/,
  );
});

test("product validation rejects unsafe values and accepts normalized drafts", () => {
  const valid = {
    name: "  Demo Essence  ",
    cardName: "  ",
    brand: "  Demo Lab ",
    category: " Skincare ",
    description: "  A lightweight demo essence for tests.  ",
    price: "590.50",
    status: "draft",
  };
  const result = admin.validateAdminProductForm(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.name, "Demo Essence");
  assert.equal(result.value.cardName, null);
  assert.equal(result.value.brand, "Demo Lab");
  assert.equal(result.value.priceSatang, 59050);
  assert.equal(result.value.status, "draft");

  const invalidCases = [
    { ...valid, name: " " },
    { ...valid, name: "x".repeat(121) },
    { ...valid, brand: "x" },
    { ...valid, category: "x" },
    { ...valid, description: "short" },
    { ...valid, price: "0" },
    { ...valid, price: "1.234" },
    { ...valid, price: "-5" },
    { ...valid, price: "1,000" },
    { ...valid, price: "1000001" },
    { ...valid, status: "retired" },
    { ...valid, cardName: "x".repeat(81) },
  ];
  for (const input of invalidCases) {
    assert.equal(admin.validateAdminProductForm(input).ok, false);
  }
});

test("product mutations add IDs from 108, preserve retired identity, and do not mutate seeds", () => {
  const valid = {
    name: "Demo Calming Mist",
    cardName: "Calming Mist",
    brand: "Demo Lab",
    category: "Skincare",
    description: "A fictional mist used only for admin dashboard tests.",
    price: "450",
    status: "active",
  };
  const original = adminData.adminDemoProducts;
  const added = admin.addAdminProduct(original, valid, now);
  assert.equal(added.ok, true);
  assert.equal(added.product.id, 108);
  assert.equal(added.product.priceSatang, 45000);
  assert.equal(added.product.image, catalog.PRODUCT_IMAGE_PLACEHOLDER);
  assert.equal(added.products[0].id, 108);
  assert.equal(original.length, 14);
  assert.equal(admin.nextAdminProductId(added.products), 109);

  const edited = admin.editAdminProduct(
    added.products,
    108,
    { ...valid, name: "Demo Calming Mist Refill", status: "draft" },
    "2026-11-17T13:00:00.000Z",
  );
  assert.equal(edited.ok, true);
  assert.equal(edited.product.createdAt, now);
  assert.equal(edited.product.updatedAt, "2026-11-17T13:00:00.000Z");
  assert.equal(edited.product.status, "draft");

  const retiredEdit = admin.editAdminProduct(original, 1, valid, now);
  assert.equal(retiredEdit.ok, false);

  const retiredResult = admin.retireAdminProduct(original, 101, now);
  assert.equal(retiredResult.ok, true);
  assert.equal(retiredResult.product.status, "retired");
  assert.equal(retiredResult.product.name, "Heartleaf 77 Soothing Toner, 250ml");
  assert.equal(retiredResult.product.featuredRank, null);
  assert.equal(original.find((product) => product.id === 101).status, "active");
  assert.equal(admin.retireAdminProduct(original, 1, now).ok, false);
});

test("product filters search, category, status, and sort without mutating data", () => {
  const products = adminData.adminDemoProducts;
  assert.equal(admin.filterAdminProducts(products, { status: "active" }).length, 7);
  assert.equal(admin.filterAdminProducts(products, { status: "retired" }).length, 7);
  assert.deepEqual(
    admin.filterAdminProducts(products, { search: "anua" }).map((item) => item.id),
    [101],
  );
  assert.equal(admin.filterAdminProducts(products, { category: "Makeup" }).length, 2);
  assert.equal(
    admin.filterAdminProducts(products, { sort: "price-asc" })[0].id,
    106,
  );
  assert.equal(
    admin.filterAdminProducts(products, { sort: "price-desc" })[0].id,
    107,
  );
  assert.equal(
    admin.filterAdminProducts(products, { sort: "name-asc" })[0].name <=
      admin.filterAdminProducts(products, { sort: "name-asc" })[1].name,
    true,
  );
});

test("order transitions enforce the demo state machine and keep totals intact", () => {
  const orders = adminData.adminDemoOrders;
  const pending = orders.find(
    (order) => order.orderNumber === "SG-20261108-7D1A9C5E",
  );
  assert.deepEqual(admin.getAdminOrderTransitions("pending"), [
    "confirmed",
    "cancelled",
  ]);
  assert.deepEqual(admin.getAdminOrderTransitions("delivered"), []);
  assert.equal(admin.canTransitionAdminOrderStatus("pending", "confirmed"), true);
  assert.equal(admin.canTransitionAdminOrderStatus("pending", "shipped"), false);

  const updated = admin.updateAdminOrderStatus(
    orders,
    pending.orderNumber,
    "confirmed",
    now,
  );
  assert.equal(updated.ok, true);
  assert.equal(updated.order.status, "confirmed");
  assert.equal(updated.order.updatedAt, now);
  assert.equal(updated.order.totalSatang, pending.totalSatang);
  assert.equal(updated.order.totalItems, pending.totalItems);
  assert.equal(
    orders.find((order) => order.orderNumber === pending.orderNumber).status,
    "pending",
  );
  assert.equal(
    admin.updateAdminOrderStatus(
      orders,
      pending.orderNumber,
      "delivered",
      now,
    ).ok,
    false,
  );
  assert.equal(
    admin.updateAdminOrderStatus(
      orders,
      "SG-20261103-6A4C2D8F",
      "confirmed",
      now,
    ).ok,
    false,
  );
  assert.equal(
    admin.updateAdminOrderStatus(orders, "missing", "confirmed", now).ok,
    false,
  );
});

test("order and customer filters derive useful read models", () => {
  const orders = adminData.adminDemoOrders;
  assert.equal(admin.filterAdminOrders(orders, { source: "legacy_import" }).length, 2);
  assert.equal(admin.filterAdminOrders(orders, { status: "delivered" }).length, 3);
  assert.deepEqual(
    admin.filterAdminOrders(orders, { search: "mina" }).map(
      (order) => order.orderNumber,
    ),
    ["SG-20261112-4F7A2C9D", "SG-20261029-8F2E4B6D"],
  );
  assert.equal(
    admin.filterAdminOrders(orders, { sort: "total-desc" })[0].totalSatang,
    177000,
  );

  const summaries = admin.getAdminCustomerSummaries(
    adminData.adminDemoCustomers,
    orders,
  );
  const mina = summaries.find((customer) => customer.id === "CUS-1001");
  const jin = summaries.find((customer) => customer.id === "CUS-1006");
  assert.equal(mina.orderCount, 2);
  assert.equal(mina.spentSatang, 350000);
  assert.equal(jin.orderCount, 1);
  assert.equal(jin.spentSatang, 0);
  assert.equal(
    admin.filterAdminCustomers(summaries, { status: "inactive" }).length,
    1,
  );
  assert.equal(
    admin.filterAdminCustomers(summaries, { sort: "spend-desc" })[0].id,
    "CUS-1001",
  );

  const updated = admin.updateAdminCustomerStatus(
    adminData.adminDemoCustomers,
    "CUS-1005",
    "active",
  );
  assert.equal(updated.ok, true);
  assert.equal(updated.customer.status, "active");
  assert.equal(
    adminData.adminDemoCustomers.find((customer) => customer.id === "CUS-1005")
      .status,
    "inactive",
  );
});

test("review metrics, filters, and moderation are session-safe", () => {
  const reviews = adminData.adminDemoReviews;
  const metrics = admin.getAdminReviewMetrics(reviews);
  assert.equal(metrics.reviewCount, 6);
  assert.equal(metrics.visibleCount, 5);
  assert.equal(metrics.hiddenCount, 1);
  assert.equal(metrics.lowRatingCount, 1);
  assert.equal(metrics.averageRating, 3.8);
  assert.equal(admin.filterAdminReviews(reviews, { visibility: "hidden" }).length, 1);
  assert.equal(admin.filterAdminReviews(reviews, { rating: 5 }).length, 2);
  assert.equal(
    admin.filterAdminReviews(reviews, { search: "sunscreen" }).length,
    2,
  );

  const updated = admin.updateAdminReviewVisibility(reviews, "REV-2006", true);
  assert.equal(updated.ok, true);
  assert.equal(updated.review.isHidden, true);
  assert.equal(
    reviews.find((review) => review.id === "REV-2006").isHidden,
    false,
  );
  assert.equal(
    admin.updateAdminReviewVisibility(updated.reviews, "REV-2006", true).ok,
    false,
  );
});

test("admin demo surfaces stay isolated from customer storage and remote services", () => {
  const files = [
    ...walk("app/admin"),
    ...walk("components/admin"),
    path.join(root, "context/AdminDemoContext.tsx"),
    path.join(root, "lib/admin-demo.ts"),
    path.join(root, "data/admin-demo.ts"),
  ];
  const source = files
    .map((file) => fs.readFileSync(file, "utf8"))
    .join("\n");

  for (const forbidden of [
    "localStorage",
    "sessionStorage",
    "document.cookie",
    "XMLHttpRequest",
    "fetch(",
    "createClient",
    "@supabase/",
    "@/lib/stores",
    "@/context/CartContext",
    "@/context/WishlistContext",
    "Math.random",
  ]) {
    assert.equal(
      source.includes(forbidden),
      false,
      `admin demo must not contain ${forbidden}`,
    );
  }

  const shell = fs.readFileSync(
    path.join(root, "components/admin/AdminShell.tsx"),
    "utf8",
  );
  assert.match(shell, /Products and images persist when Supabase is available/);
  assert.match(shell, /remain isolated demo data/);
  assert.match(shell, /reset when the page reloads/);

  const layout = fs.readFileSync(
    path.join(root, "app/admin/layout.tsx"),
    "utf8",
  );
  assert.match(layout, /robots/);
  assert.match(layout, /index: false/);
  assert.match(layout, /AdminDemoProvider/);
});

test("all admin routes exist with metadata and do not import customer pages", () => {
  const routes = [
    "app/admin/page.tsx",
    "app/admin/products/page.tsx",
    "app/admin/orders/page.tsx",
    "app/admin/customers/page.tsx",
    "app/admin/reviews/page.tsx",
  ];
  for (const route of routes) {
    const source = fs.readFileSync(path.join(root, route), "utf8");
    assert.match(source, /export const metadata/);
    assert.doesNotMatch(source, /@\/app\/(cart|checkout|orders|shop|wishlist)/);
  }
  assert.ok(fs.existsSync(path.join(root, "app/admin/loading.tsx")));
  const errorSource = fs.readFileSync(
    path.join(root, "app/admin/error.tsx"),
    "utf8",
  );
  assert.match(errorSource, /retry/);
  assert.doesNotMatch(errorSource, /\breset\b/);
});
