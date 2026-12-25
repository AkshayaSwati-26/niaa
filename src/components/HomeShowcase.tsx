"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import Card from "./Card";
import LotusLine from "./LotusLine";
import { inr } from "./Frame";
import { useLang } from "@/lib/i18n";

const ease = [.22, 1, .36, 1] as const;
const preview = [
  { id: "sample-p1", slug: "peacock-aari-preview", title: "Peacock Aari Blouse", category: "blouses", price: 8500, description: "Handworked silk with fine antique thread.", images: [], variants: [], colours: ["#8F2E55", "#D2A74E"], bestSeller: true, newArrival: true },
  { id: "sample-p2", slug: "rose-kanchi-preview", title: "Rose Kanchipuram Saree", category: "sarees", price: 21800, description: "A luminous silk drape for special occasions.", images: [], variants: [], colours: ["#C2457A", "#BF9340"], bestSeller: true, newArrival: true },
  { id: "sample-p3", slug: "embroidered-kurti-preview", title: "Hand-embroidered Kurti", category: "kurtis", price: 3200, description: "Soft cotton with carefully placed handwork.", images: [], variants: [], colours: ["#739784", "#E3C887"], bestSeller: true, newArrival: true },
  { id: "sample-p4", slug: "champagne-tissue-preview", title: "Champagne Tissue Saree", category: "sarees", price: 12800, description: "A soft shimmering weave with a fine zari edge.", images: [], variants: [], colours: ["#D8C28E", "#F4D3D6"], bestSeller: false, newArrival: true },
  { id: "sample-p5", slug: "blush-pearl-preview", title: "Blush Pearl Blouse", category: "blouses", price: 8900, description: "Blush silk with a trail of delicate pearls.", images: [], variants: [], colours: ["#E8A4B5", "#FBF6EE"], bestSeller: false, newArrival: true },
  { id: "sample-p6", slug: "mint-kurti-preview", title: "Mint Cotton Kurti", category: "kurtis", price: 2400, description: "Easy cotton with small resham sprigs.", images: [], variants: [], colours: ["#A7CDB9", "#FBF6EE"], bestSeller: false, newArrival: true },
];
const shapes = ["shop"] as const;

function useWishlist() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => { fetch("/api/wishlist").then((r) => r.ok ? r.json() : []).then((items) => setIds(Array.isArray(items) ? items.map((x: any) => x.productId) : [])).catch(() => {}); }, []);
  const toggle = async (id: string) => {
    const remove = ids.includes(id);
    setIds((old) => remove ? old.filter((x) => x !== id) : [...old, id]);
    try { await fetch("/api/wishlist", { method: remove ? "DELETE" : "POST", body: JSON.stringify({ productId: id }) }); } catch {}
  };
  return { ids, toggle };
}

function SkeletonStrip() {
  return <div aria-hidden="true" className="flex gap-5 overflow-hidden">{[0, 1, 2, 3].map((i) => <div key={i} className="w-[min(70vw,260px)] shrink-0 animate-pulse"><div className="aspect-[4/5] rounded-[28px] bg-champagne"/><div className="mt-4 h-4 w-2/3 rounded bg-wine/10"/><div className="mt-2 h-4 w-1/3 rounded bg-wine/10"/></div>)}</div>;
}

export function NewArrivals() {
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const { ids, toggle } = useWishlist();
  useEffect(() => { const controller = new AbortController(); fetch("/api/products?sort=new&limit=12&offset=0", { signal: controller.signal }).then((r) => r.ok ? r.json() : Promise.reject()).then((data) => setProducts(data.items?.length ? data.items : preview)).catch(() => setProducts(preview)).finally(() => setLoading(false)); return () => controller.abort(); }, []);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * Math.min(340, rail.current.clientWidth * .75), behavior: reduce ? "auto" : "smooth" });
  const update = () => { const node = rail.current; if (node) setProgress(node.scrollWidth <= node.clientWidth ? 0 : node.scrollLeft / (node.scrollWidth - node.clientWidth)); };
  return <section id="new-arrivals" data-bg-scene="#F4D3D6" className="atelier-surface relative overflow-hidden bg-[linear-gradient(145deg,#fff9f4_0%,#f8e9e7_52%,#f5ebe9_100%)] py-20 sm:py-28">
    <LotusLine watermark animateDraw={false} className="absolute -right-36 top-8 w-[430px]" />
    <div className="relative z-[1] px-5 sm:px-8 lg:px-16">
      <motion.div initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true }} transition={{ duration: 1, ease }} className="mb-8 flex items-end justify-between gap-4 sm:mb-12">
        <div><p className={`text-[10px] uppercase text-[#8F6434] sm:text-xs ${lang === "ta" ? "tracking-normal" : "tracking-[.28em]"}`}>{lang === "ta" ? "புதிதாக" : "Just in"}</p><h2 className="lux-heading mt-2 font-serif text-4xl font-light sm:text-6xl">New arrivals</h2></div>
        <Link href="/shop?sort=new" className="hidden border-b border-gold pb-1 text-xs uppercase tracking-[.16em] sm:block">View all new arrivals</Link>
      </motion.div>
      {loading ? <SkeletonStrip /> : <>
        <div ref={rail} onScroll={update} onPointerDown={(event) => { if (event.pointerType !== "mouse" || !rail.current) return; suppressClick.current = false; pointer.current = { x: event.clientX, left: rail.current.scrollLeft, moved: false }; rail.current.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { const start = pointer.current; if (!start || !rail.current) return; const delta = event.clientX - start.x; if (Math.abs(delta) > 5) { start.moved = true; suppressClick.current = true; } if (start.moved) rail.current.scrollLeft = start.left - delta; }} onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }} onClickCapture={(event) => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }} className="flex cursor-grab select-none snap-x snap-mandatory items-center gap-5 overflow-x-auto overscroll-x-contain px-1 pb-6 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="New arrivals carousel" data-cursor="Drag">
          {products.slice(0, 12).map((product, index) => <motion.div key={product.id || product.slug} whileHover={reduce ? undefined : { y: index % 2 ? -5 : 0 }} transition={{ duration: .8, ease }} className={`w-[min(70vw,270px)] shrink-0 snap-center ${index % 2 ? "mt-10" : "-mt-2"}`}>
            <Card p={product} wish={ids.includes(product.id)} onWish={() => product.id && !product.id.startsWith("sample-") && toggle(product.id)} i={index} shape={shapes[index % shapes.length]} imageReveal />
          </motion.div>)}
        </div>
        <div className="mt-3 flex items-center gap-4"><div className="soft-divider flex-1 overflow-hidden"><div className="h-px origin-left bg-gradient-to-r from-rose via-gold to-lightGold transition-transform" style={{ transform: `scaleX(${Math.max(.08, progress)})` }}/></div><button onClick={() => move(-1)} aria-label="Previous new arrivals" className="soft-glass gold-glow grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">←</button><button onClick={() => move(1)} aria-label="Next new arrivals" className="soft-glass gold-glow grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">→</button></div>
      </>}
      <Link href="/shop?sort=new" className="mt-7 inline-block border-b border-gold pb-1 text-[10px] uppercase tracking-[.16em] sm:hidden">View all new arrivals</Link>
    </div>
  </section>;
}

export function BestSellers() {
  const { lang } = useLang();
  const reduce = useReducedMotion();
  const [products, setProducts] = useState<any[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const controller = new AbortController(); fetch("/api/products?badge=best&limit=6&offset=0", { signal: controller.signal }).then((r) => r.ok ? r.json() : Promise.reject()).then((data) => setProducts(data.items?.length ? data.items : preview.slice(0, 6))).catch(() => setProducts(preview.slice(0, 6))).finally(() => setLoading(false)); return () => controller.abort(); }, []);
  const items = useMemo(() => products.slice(0, 6), [products]);
  const current = items[Math.min(selected, Math.max(0, items.length - 1))];
  return <section id="best-sellers" data-bg-scene="#F1E4CF" className="atelier-surface relative overflow-hidden bg-[linear-gradient(130deg,#F4D3D6_0%,#F1E4CF_62%,#FBF6EE_100%)] px-5 py-20 sm:px-8 sm:py-28 lg:px-16">
    <LotusLine watermark animateDraw={false} className="absolute -left-44 top-8 w-[530px]" />
    <div className="relative z-[1] mx-auto max-w-[1500px]">
      <motion.div initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true }} transition={{ duration: 1, ease }} className="mb-8 sm:mb-12"><p className={`text-[10px] uppercase text-[#8F6434] sm:text-xs ${lang === "ta" ? "tracking-normal" : "tracking-[.28em]"}`}>{lang === "ta" ? "அனைவரும் விரும்பியது" : "Most loved"}</p><h2 className="lux-heading mt-2 font-serif text-4xl font-light sm:text-6xl">Best sellers</h2></motion.div>
      {loading ? <SkeletonStrip /> : current && <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-16">
        <ol className="order-2 grid lg:order-1">
          {items.map((product, index) => <li key={product.id || product.slug}>
            <button type="button" onMouseEnter={() => setSelected(index)} onFocus={() => setSelected(index)} onClick={() => setSelected(index)} aria-pressed={selected === index} className={`group grid w-full grid-cols-[3.5rem_1fr_auto] items-baseline gap-2 border-b border-wine/15 py-4 text-left transition-opacity sm:py-5 ${selected === index ? "opacity-100" : "opacity-55 hover:opacity-90"}`}>
              <span className="font-serif text-2xl text-gold">{String(index + 1).padStart(2, "0")}</span><span className="relative font-serif text-xl leading-tight sm:text-3xl"><span>{product.title}</span><span className={`absolute -bottom-1 left-0 h-px bg-gold transition-transform duration-500 ${selected === index ? "w-full origin-left scale-x-100" : "w-full origin-left scale-x-0"}`}/></span><span className="whitespace-nowrap text-xs sm:text-sm">{inr(product.price)}</span>
            </button>
          </li>)}
        </ol>
        <div className="order-1 lg:order-2">
          <AnimatePresence mode="wait"><motion.article key={current.id || current.slug} initial={reduce ? false : { opacity: 0, x: 16, clipPath: "inset(4% 4% 4% 4% round 28px)" }} animate={{ opacity: 1, x: 0, clipPath: "inset(0% 0% 0% 0% round 28px)" }} exit={reduce ? undefined : { opacity: 0, x: -12 }} transition={{ duration: .6, ease }} className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-gradient-to-br from-rose via-champagne to-mauve shadow-[0_35px_80px_-35px_rgba(74,18,48,.35)] sm:aspect-[5/3] lg:aspect-[4/3]">
            {current.images?.[0] && <img src={current.images[0]} alt="" loading="lazy" width="1200" height="900" className="absolute inset-0 h-full w-full object-cover" />}
            {!current.images?.[0] && <div className="atelier-placeholder absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,.56),transparent_44%),linear-gradient(135deg,#F4D3D6,#BF9340_52%,#7A3E65)]"/>}
            <div className="absolute inset-0 bg-gradient-to-t from-wine/80 via-wine/5 to-transparent"/><div className="absolute bottom-0 left-0 right-0 p-5 text-ivory sm:p-8"><span className="rounded-full border border-lightGold/70 bg-wine/35 px-3 py-1 text-[9px] uppercase tracking-[.15em]">Best seller</span><h3 className="mt-3 font-serif text-3xl sm:text-4xl">{current.title}</h3><Link href={`/product/${current.slug}`} className="mt-3 inline-block border-b border-lightGold pb-1 text-[10px] uppercase tracking-[.16em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-lightGold">Shop this piece</Link></div>
          </motion.article></AnimatePresence>
        </div>
      </div>}
    </div>
  </section>;
}
