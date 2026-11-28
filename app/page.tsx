import Link from "next/link";
import Navbar from "@/components/Navbar";
import HomeProducts from "@/components/HomeProducts";
import CategorySection from "@/components/home/CategorySection";
import CollectionSection from "@/components/home/CollectionSection";
import HomeHero from "@/components/home/HomeHero";
import SiteFooter from "@/components/home/SiteFooter";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <HomeHero />
      <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-6 py-10 sm:py-12">
        <div className="mb-7 flex flex-col gap-4 border-b border-[#E6DAD2] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A94D6B]">Handpicked for You</p>
            <h2 id="featured-heading" className="font-serif text-3xl leading-tight text-[#29252A] sm:text-4xl">Featured Products</h2>
          </div>
          <Link href="/shop" className="inline-flex min-h-11 w-fit items-center gap-3 rounded-full border border-[#DDC7CC] px-5 text-sm font-medium text-[#A94D6B] transition-colors hover:border-[#A94D6B] hover:bg-[#F8E8ED]">
            View All Products <span aria-hidden="true">→</span>
          </Link>
        </div>
        <HomeProducts featured />
      </section>
      <CategorySection />
      <CollectionSection
        title="Explore the Collection"
        eyebrow="Your Daily Ritual"
        description="Discover your next beauty essential"
        linkText="Shop All Products →"
      />
      <SiteFooter />
    </main>
  );
}
