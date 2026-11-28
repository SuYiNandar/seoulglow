import type {
  AdminOrder,
  AdminOrderItem,
  AdminOrderSource,
  AdminOrderStatus,
} from "./types";

type DemoOrderInput = {
  orderNumber: string;
  customerId: string;
  customerName: string;
  createdAt: string;
  updatedAt?: string;
  status: AdminOrderStatus;
  source: AdminOrderSource;
  items: Omit<AdminOrderItem, "lineTotalSatang">[];
  shippingSatang?: number;
};

function demoOrder({
  orderNumber,
  customerId,
  customerName,
  createdAt,
  updatedAt,
  status,
  source,
  items,
  shippingSatang = 0,
}: DemoOrderInput): AdminOrder {
  const normalizedItems = items.map((item) => ({
    ...item,
    lineTotalSatang: item.unitPriceSatang * item.quantity,
  }));
  const subtotalSatang = normalizedItems.reduce(
    (total, item) => total + item.lineTotalSatang,
    0,
  );

  return {
    orderNumber,
    customerId,
    customerName,
    createdAt,
    updatedAt: updatedAt ?? createdAt,
    status,
    source,
    items: normalizedItems,
    totalItems: normalizedItems.reduce((total, item) => total + item.quantity, 0),
    subtotalSatang,
    shippingSatang,
    totalSatang: subtotalSatang + shippingSatang,
  };
}

export const adminDemoOrders: AdminOrder[] = [
  demoOrder({
    orderNumber: "SG-20261112-4F7A2C9D",
    customerId: "CUS-1001",
    customerName: "Mina Demo",
    createdAt: "2026-11-12T10:24:00.000Z",
    status: "delivered",
    source: "web_demo",
    items: [
      {
        productId: 101,
        name: "Heartleaf 77 Soothing Toner, 250ml",
        quantity: 2,
        unitPriceSatang: 59000,
      },
      {
        productId: 103,
        name: "DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml",
        quantity: 1,
        unitPriceSatang: 55000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261111-9B3D5E7A",
    customerId: "CUS-1002",
    customerName: "Lina Demo",
    createdAt: "2026-11-11T14:10:00.000Z",
    status: "shipped",
    source: "web_demo",
    items: [
      {
        productId: 105,
        name: "Hyaluronic Acid Watery Sun Gel, 50ml",
        quantity: 1,
        unitPriceSatang: 55000,
      },
      {
        productId: 104,
        name: "1025 Dokdo Cleanser, 150ml",
        quantity: 1,
        unitPriceSatang: 49000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261110-2C8E6F4B",
    customerId: "CUS-1003",
    customerName: "Nara Demo",
    createdAt: "2026-11-10T08:45:00.000Z",
    status: "confirmed",
    source: "web_demo",
    items: [
      {
        productId: 102,
        name: "Madagascar Centella Ampoule, 100ml",
        quantity: 1,
        unitPriceSatang: 69000,
      },
      {
        productId: 106,
        name: "Ink Mood Glowy Tint — #03 Rose In Mind",
        quantity: 2,
        unitPriceSatang: 35000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261108-7D1A9C5E",
    customerId: "CUS-1004",
    customerName: "Sora Demo",
    createdAt: "2026-11-08T16:30:00.000Z",
    status: "pending",
    source: "web_demo",
    items: [
      {
        productId: 107,
        name: "Shadow Palette #01 Sugar Brownie",
        quantity: 1,
        unitPriceSatang: 99000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261106-3E5B7A1C",
    customerId: "CUS-1005",
    customerName: "Pim Demo",
    createdAt: "2026-11-06T11:05:00.000Z",
    status: "delivered",
    source: "legacy_import",
    items: [
      {
        productId: 2,
        name: "Relief Sun Sunscreen",
        quantity: 1,
        unitPriceSatang: 59000,
      },
      {
        productId: 101,
        name: "Heartleaf 77 Soothing Toner, 250ml",
        quantity: 1,
        unitPriceSatang: 59000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261103-6A4C2D8F",
    customerId: "CUS-1006",
    customerName: "Jin Demo",
    createdAt: "2026-11-03T09:20:00.000Z",
    status: "cancelled",
    source: "web_demo",
    items: [
      {
        productId: 106,
        name: "Ink Mood Glowy Tint — #03 Rose In Mind",
        quantity: 1,
        unitPriceSatang: 35000,
      },
      {
        productId: 105,
        name: "Hyaluronic Acid Watery Sun Gel, 50ml",
        quantity: 1,
        unitPriceSatang: 55000,
      },
    ],
  }),
  demoOrder({
    orderNumber: "SG-20261029-8F2E4B6D",
    customerId: "CUS-1001",
    customerName: "Mina Demo",
    createdAt: "2026-10-29T13:55:00.000Z",
    status: "delivered",
    source: "legacy_import",
    items: [
      {
        productId: 4,
        name: "Lip Sleeping Mask",
        quantity: 1,
        unitPriceSatang: 79000,
      },
      {
        productId: 7,
        name: "Ceramide Ato Top to Toe Wash",
        quantity: 1,
        unitPriceSatang: 49000,
      },
      {
        productId: 104,
        name: "1025 Dokdo Cleanser, 150ml",
        quantity: 1,
        unitPriceSatang: 49000,
      },
    ],
  }),
];
