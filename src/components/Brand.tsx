import Link from "next/link";

export function BrandMark({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return <Link href="/" aria-label="Niaa Boutique home" className={`inline-flex shrink-0 items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold ${className}`}>
    <img src="/brand/niaa-rose-gold.webp" alt="Niaa" width="1033" height="648" loading={priority ? "eager" : "lazy"} className="h-full w-full object-contain" />
  </Link>;
}

export function BrandWatermark() {
  return <div aria-hidden="true" className="pointer-events-none fixed bottom-4 right-3 z-0 hidden w-32 opacity-[.045] mix-blend-multiply sm:block md:bottom-7 md:right-7 md:w-44">
    <img src="/brand/niaa-rose-gold.webp" alt="" width="1033" height="648" loading="lazy" className="h-auto w-full" />
  </div>;
}
