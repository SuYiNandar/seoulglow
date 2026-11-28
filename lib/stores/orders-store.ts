"use client";

import { ORDERS_STORAGE_KEY } from "@/data/orders";
import { createBrowserStore } from "../browser-store";
import { validateOrders } from "../stored-data";

export const ordersStore = createBrowserStore(ORDERS_STORAGE_KEY, "orders", validateOrders);
