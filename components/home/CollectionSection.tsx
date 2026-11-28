import Link from "next/link";
import HomeProducts from "@/components/HomeProducts";

type CollectionSectionProps = {
  title: string;
  eyebrow: string;
  description?: string;
  linkText: string;
};

export default function CollectionSection({ title, eyebrow, description, linkText }: CollectionSectionProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 text-center">
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-[#A94D6B]">{eyebrow}</p>
        <h2 className="font-serif text-4xl text-[#29252A]">{title}</h2>
        {description && <p className="mt-3 text-gray-600">{description}</p>}
      </div>
      <HomeProducts />
      <div className="mt-10 text-center">
        <Link
          href="/shop"
          className="inline-block rounded-full border border-[#C76E8B] px-8 py-3 text-[#A94D6B] transition hover:bg-[#A94D6B] hover:text-white"
        >
          {linkText}
        </Link>
      </div>
    </section>
  );
}
