import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { publicImageClient } from "@/lib/product-images/public";
import { toCatalogProduct } from "./products";

// Explicit public fields: no edit versions, create keys, timestamps or storage metadata.
export const publicProductSelect = "id,name,card_name,brand,category,description,price_satang,featured_rank,product_images(url,sort_order)";
export const readActiveProducts = cache(async () => {
  await connection();
  const { data, error } = await publicImageClient().from("products")
    .select(publicProductSelect).eq("status", "active")
    .order("featured_rank", { ascending: true, nullsFirst: false }).order("id")
    .abortSignal(AbortSignal.timeout(10000));
  if (error || !data) throw new Error("The live catalog is temporarily unavailable. Please try again.");
  return data.map(toCatalogProduct);
});
