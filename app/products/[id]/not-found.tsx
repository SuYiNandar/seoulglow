import Link from "next/link";

export default function ProductNotFound() {
  return (
    <section className="px-6 py-20 text-center">
      <h1 className="font-serif text-3xl text-[#29252A]">
        Product unavailable
      </h1>
      <p className="mt-4 text-gray-600">
        This product is no longer available in the current collection.
      </p>
      <Link
        href="/shop"
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#A94D6B] px-7 py-3 text-white"
      >
        Explore the collection
      </Link>
    </section>
  );
}
