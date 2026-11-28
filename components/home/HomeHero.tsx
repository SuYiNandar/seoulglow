import Image from "next/image";
import Link from "next/link";

export default function HomeHero() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <div className="grid items-center gap-8 rounded-3xl bg-[#F2ECE5] px-6 py-8 sm:px-8 sm:py-12 lg:grid-cols-2 lg:gap-10 lg:px-14">
        <div>
          <p className="mb-6 text-sm uppercase tracking-[0.2em] text-[#A94D6B]">
            SeoulGlow · Korean Beauty
          </p>
          <h1 className="font-serif text-4xl leading-tight text-[#29252A] sm:text-5xl lg:text-6xl">
            Beauty in
            <br />
            <span className="italic text-[#A94D6B]">
              Every Detail.
            </span>
          </h1>
          <p className="mt-8 max-w-md leading-8 text-gray-600">
            Discover thoughtfully selected Korean skincare
            and makeup essentials for your everyday glow.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-block rounded-full bg-[#29252A] px-9 py-4 text-white transition hover:bg-[#943E59]"
          >
            Explore Collection →
          </Link>
          <p className="mt-5 text-xs text-gray-600">
            Academic demo store · No real purchases
          </p>
        </div>
        <div className="relative flex h-[280px] items-center justify-center overflow-hidden rounded-3xl bg-[#F8F5F3] sm:h-[350px] lg:h-[430px]">
          <Image
            fill
            sizes="(max-width: 1023px) 100vw, 50vw"
            loading="eager"
            src="/images/medicube-hero.jpg"
            alt="Medicube Pink PDRN Collection"
            className="h-full w-full object-contain"
          />
        </div>
      </div>
    </section>
  );
}
