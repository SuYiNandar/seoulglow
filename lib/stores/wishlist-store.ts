"use client";

import { createBrowserStore } from "../browser-store";
import { validateWishlist } from "../stored-data";

export const wishlistStore = createBrowserStore("seoulglow-wishlist", "wishlist", validateWishlist);
