"use client";

import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import ShopContent from "@/components/shop/ShopContent";

export default function ShopPage() {
  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <Suspense
        fallback={
          <div className="py-20 text-center text-gray-600">
            Loading products...
          </div>
        }
      >
        <ShopContent />
      </Suspense>
    </main>
  );
}
