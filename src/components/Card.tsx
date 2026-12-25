"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { inr } from "./Frame";
import { useCart } from "@/lib/cart";

const GRADIENTS = ["from-[#f4d9dc] via-[#e8bec8] to-[#cf7f91]", "from-[#f8ead9] via-[#d8b77d] to-[#947048]", "from-[#f1e3ed] via-[#deb8cb] to-[#a96888]", "from-[#f6e1d8] via-[#d5b7a8] to-[#548578]"];
const ease = [.22, 1, .36, 1] as const;

function QuickView({ product, close }: { product: any; close: () => void }) {
  const cart = useCart();
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [variant, setVariant] = useState<any>(null);
  const [error, setError] = useState("");
  const [image, setImage] = useState(product.images?.[0] || "");

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); close(); }
      if (event.key !== "Tab" || !dialog.current) return;
      const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], select, input, [tabindex]:not([tabindex="-1"])'));
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("keydown", onKeyDown); previous?.focus(); };
  }, [close]);

  return <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-plum/45 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
    <motion.div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="quick-view-title" layoutId={`quick-${product.id}`} initial={{ opacity: 0, y: 24, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: .98 }} transition={{ duration: .35, ease }} className="relative grid max-h-[92svh] w-full max-w-4xl overflow-auto rounded-softer bg-pearl shadow-[0_32px_100px_-30px_rgba(35,10,29,.45)] md:grid-cols-2">
      <button ref={closeButton} type="button" onClick={close} aria-label="Close quick view" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-pearl/90 text-plum shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">×</button>
      <div className={`relative min-h-[280px] aspect-[4/5] overflow-hidden rounded-soft bg-gradient-to-br ${GRADIENTS[product.title.length % GRADIENTS.length]}`}>
        {image ? <img src={image} alt={product.title} className="absolute inset-0 h-full w-full object-cover"/> : <div className="absolute inset-0 grid place-items-center p-10 text-center font-serif text-3xl text-plum/60">{product.title}</div>}
        {product.images?.length > 1 && <div className="absolute bottom-3 left-3 right-3 flex justify-center gap-2">{product.images.map((src: string, index: number) => <button key={src} type="button" aria-label={`View image ${index + 1}`} onClick={() => setImage(src)} className={`h-12 w-10 overflow-hidden rounded-soft border-2 ${image === src ? "border-pearl" : "border-pearl/50"}`}><img src={src} alt="" className="h-full w-full object-cover"/></button>)}</div>}
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-10">
        <p className="text-[10px] font-medium uppercase tracking-[.2em] text-orchid">{product.category}</p>
        <h2 id="quick-view-title" className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">{product.title}</h2>
        <p className="mt-3 text-xl">{inr(product.price)}</p>
        <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-plum/75">{product.description}</p>
        <fieldset className="mt-6">
          <legend className="text-xs uppercase tracking-[.16em]">Choose size</legend>
          <div className="mt-3 flex flex-wrap gap-2">{(product.variants || []).map((item: any) => { const available = product.madeToOrder || item.stock > 0; return <button key={item.id} type="button" disabled={!available} aria-pressed={variant?.id === item.id} onClick={() => { setVariant(item); setError(""); }} className={`min-w-12 rounded-full border px-4 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid disabled:cursor-not-allowed disabled:opacity-40 ${variant?.id === item.id ? "border-plum bg-plum text-pearl" : "border-plum/25 hover:border-orchid"}`}>{item.size}</button>; })}</div>
        </fieldset>
        <button type="button" onClick={() => { if (!variant) { setError("Choose a size to continue."); return; } cart.add({ variantId: variant.id, title: product.title, size: variant.size, price: product.price, qty: 1, image: product.images?.[0] }); close(); }} className="mt-6 rounded-full bg-orchid px-6 py-4 text-xs font-medium uppercase tracking-[.18em] text-white shadow-[0_16px_40px_-18px_#B03A6F] transition hover:bg-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum">Add to bag</button>
        <p role="alert" className="mt-2 min-h-5 text-sm text-orchid">{error}</p>
        <Link href={`/product/${product.slug}`} onClick={close} className="mt-3 text-center text-sm underline decoration-plum/30 underline-offset-4 hover:decoration-orchid">View full details</Link>
      </div>
    </motion.div>
  </motion.div>;
}

type CardShape = "shop" | "leaf" | "oval" | "arch" | "notched" | "petal";
export default function Card({ p, wish, onWish, i = 0, shape = "shop", sharedImage = false, imageReveal = false }: { p: any; wish?: boolean; onWish?: () => void; i?: number; shape?: CardShape; sharedImage?: boolean; imageReveal?: boolean }) {
  const reduced = useReducedMotion();
  const reveal = imageReveal && !reduced;
  const [quick, setQuick] = useState(false);
  const [hover, setHover] = useState(false);
  const [pointer, setPointer] = useState("50% 50%");
  const images: string[] = Array.isArray(p.images) ? p.images : [];
  const colors: string[] = Array.isArray(p.colours) ? p.colours : [];
  const shapeClass: Record<CardShape, string> = { shop: "rounded-soft", leaf: "rounded-[48px_6px_48px_6px]", oval: "rounded-[999px_999px_24px_24px]", arch: "rounded-t-[999px] rounded-b-soft", notched: "[clip-path:polygon(0_0,calc(100%-30px)_0,100%_30px,100%_100%,0_100%)]", petal: "carousel-petal" };
  return <>
    <motion.article initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -5% 0px" }} transition={{ duration: .65, delay: (i % 4) * .06, ease }} whileHover={{ y: -6 }} className="group min-w-0">
      <div onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); setPointer(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`); }} data-cursor="View" className={`relative aspect-[4/5] overflow-hidden ${shapeClass[shape]} bg-gradient-to-br from-pearl via-peach/70 to-mist shadow-[0_18px_55px_-38px_rgba(59,19,48,.32)] transition-shadow duration-500 group-hover:shadow-[0_28px_65px_-30px_rgba(59,19,48,.38)]`}>
        <Link href={`/product/${p.slug}`} aria-label={p.title} className="absolute inset-0 block focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-orchid">
          {images[0] ? <>
            <motion.img initial={reveal?{clipPath:"inset(100% 0 0 0)",scale:1.3}:false} whileInView={reveal?{clipPath:"inset(0% 0 0 0)"}:undefined} viewport={{once:true,amount:.15}} layoutId={sharedImage ? `product-image-${p.slug}` : undefined} src={images[0]} alt={p.title} loading={i < 4 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" animate={{ scale: hover ? 1.06 : 1 }} transition={{ duration: 1.2, ease }} />
            {images[1] && <motion.img src={images[1]} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover" animate={{ opacity: hover ? 1 : 0, scale: hover ? 1.04 : 1 }} transition={{ duration: 1.1, ease }} />}
          </> : <div className={`atelier-placeholder absolute inset-0 bg-gradient-to-br ${GRADIENTS[p.title.length % GRADIENTS.length]}`}><div className="absolute inset-4 rounded-[16px] border border-white/40"/><span className="absolute inset-x-6 bottom-14 text-center font-serif text-3xl text-pearl">{p.title}</span></div>}
        </Link>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: `radial-gradient(260px circle at ${pointer}, rgba(255,255,255,.38), transparent 68%)` }}/>
        <div className={`absolute flex max-w-[90%] flex-wrap gap-1.5 ${shape === "petal" ? "left-1/2 top-10 -translate-x-1/2 justify-center" : "left-3 top-3 max-w-[80%]"}`}>
          <span className="rounded-full bg-pearl/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[.08em] text-plum backdrop-blur">{p.madeToOrder ? "Made to order" : "Ready to ship"}</span>
          {p.bestSeller && <span className="rounded-full bg-gold/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[.08em] text-plum">Best seller</span>}
          {p.newArrival && <span className="rounded-full bg-orchid/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[.08em] text-white">New</span>}
        </div>
        {onWish && <motion.button type="button" whileTap={{ scale: .78 }} whileHover={{ scale: 1.08 }} onClick={onWish} aria-label={wish ? `Remove ${p.title} from wishlist` : `Add ${p.title} to wishlist`} aria-pressed={!!wish} className={`absolute grid h-10 w-10 place-items-center rounded-full bg-pearl/90 text-xl text-plum shadow-sm backdrop-blur focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid ${shape === "petal" ? "right-4 top-10" : "right-3 top-3"}`}><motion.span key={String(!!wish)} initial={{ scale: .55 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 13 }}>{wish ? "♥" : "♡"}</motion.span></motion.button>}
        <motion.button type="button" onClick={() => setQuick(true)} initial={false} animate={{ y: hover ? 0 : "110%", opacity: hover ? 1 : 0 }} transition={{ duration: .35, ease }} className="absolute inset-x-3 bottom-3 rounded-full bg-pearl/95 px-4 py-3 text-[10px] font-medium uppercase tracking-[.18em] text-plum shadow-lg backdrop-blur transition-colors hover:bg-plum hover:text-pearl focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">Quick view</motion.button>
      </div>
      <div className="px-1 pt-3">
        <p className="text-[9px] uppercase tracking-[.18em] text-orchid">{p.category}</p>
        <Link href={`/product/${p.slug}`} className="lux-heading mt-1 block font-serif text-xl leading-tight transition-opacity hover:opacity-75 sm:text-2xl">{p.title}</Link>
        <div className="mt-2 flex items-center justify-between gap-2"><p className="text-sm font-medium">{inr(p.price)}{p.comparePrice && <s className="ml-2 text-xs font-normal text-plum/45">{inr(p.comparePrice)}</s>}</p>{colors.length > 0 && <div aria-label={`${colors.length} colours available`} className="flex gap-1.5">{colors.slice(0, 4).map((color: string) => <span key={color} title={color} className="h-3.5 w-3.5 rounded-full border border-plum/15" style={{ backgroundColor: color }}/>)}</div>}</div>
      </div>
    </motion.article>
    <AnimatePresence>{quick && <QuickView product={p} close={() => setQuick(false)}/>}</AnimatePresence>
  </>;
}
