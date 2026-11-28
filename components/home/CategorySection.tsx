import Image from "next/image";
import Link from "next/link";

const categories = [
  {
    name: "Skincare",
    image: "/images/category-skincare.jpg",
  },
  {
    name: "Makeup",
    image: "/images/category-makeup.jpg",
  },
  {
    name: "Sun Care",
    image: "",
  },
];

export default function CategorySection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mb-10 text-center">
        <h2 className="font-serif text-4xl text-[#29252A]">
          Shop by Category
        </h2>
        <p className="mt-2 text-gray-600">
          Find your perfect beauty essentials
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => (
          <Link
            key={category.name}
            href={`/shop?category=${encodeURIComponent(category.name)}`}
            className="group relative flex h-56 items-center overflow-hidden rounded-2xl bg-[#F2ECE5]"
          >
            {category.image && <Image
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              src={category.image}
              alt={category.name}
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />}
            <div className="absolute inset-0 bg-gradient-to-r from-white/80 via-white/30 to-transparent" />
            <div className="relative z-10 p-7">
              <h3 className="font-serif text-3xl text-[#29252A]">
                {category.name}
              </h3>
              <span className="mt-4 inline-block rounded-full bg-[#A94D6B] px-5 py-2 text-sm text-white">
                Shop {category.name} →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
