"use client";

import { createBrowserStore } from "../browser-store";
import { validateCart } from "../stored-data";

export const cartStore = createBrowserStore("seoulglow-cart", "cart", validateCart);
