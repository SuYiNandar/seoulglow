"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ProductError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#FFF9F7] px-6 py-24 text-center">
      <h1 className="font-serif text-3xl text-[#29252A]">
        Product temporarily unavailable
      </h1>
      <p role="alert" className="mt-4 text-gray-600">
        We could not load the live product. Please try again.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-11 rounded-full bg-[#A94D6B] px-7 py-3 text-white"
        >
          Try again
        </button>
        <Link
          href="/shop"
          className="inline-flex min-h-11 items-center text-[#A94D6B] underline"
        >
          Back to shop
        </Link>
      </div>
    </main>
  );
}
