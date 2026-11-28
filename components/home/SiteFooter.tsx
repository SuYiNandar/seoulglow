import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-[#EADBD5] bg-[#F5EBE8]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row">
        <div>
          <p className="font-serif text-3xl text-[#A94D6B]">
            SeoulGlow
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Your everyday Korean beauty destination.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-6 text-sm text-[#29252A]">
          <Link href="/" className="inline-flex min-h-11 items-center px-2 hover:text-[#A94D6B]">
            Home
          </Link>
          <Link href="/shop" className="inline-flex min-h-11 items-center px-2 hover:text-[#A94D6B]">
            Shop
          </Link>
          <Link href="/cart" className="inline-flex min-h-11 items-center px-2 hover:text-[#A94D6B]">
            Cart
          </Link>
        </nav>
      </div>
      <div className="border-t border-[#EADBD5] py-5 text-center text-xs text-gray-600">
        © 2026 SeoulGlow · Academic demo store — No real purchases
      </div>
    </footer>
  );
}
