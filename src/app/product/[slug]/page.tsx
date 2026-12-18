"use client";
import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useParams } from "next/navigation";
import Frame, { inr } from "@/components/Frame";
import { useCart } from "@/lib/cart";
import Reviews from "@/components/Reviews";
import Card from "@/components/Card";

const ease = [.22, 1, .36, 1] as const;

function Gallery({ product }: { product: any }) {
  const [image, setImage] = useState(0);
  const [zoom, setZoom] = useState(false);
  const images: string[] = product.images || [];
  const current = images[image];
  return <div className="min-w-0">
    <motion.div layout className="group relative aspect-[4/5] overflow-hidden rounded-soft bg-gradient-to-br from-pearl via-peach to-mist shadow-[0_24px_65px_-48px_rgba(59,19,48,.45)]" onPointerMove={(event) => { if (event.pointerType !== "mouse") return; const box = event.currentTarget.getBoundingClientRect(); setZoom(true); event.currentTarget.style.setProperty("--zoom-origin", `${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`); }} onPointerLeave={() => setZoom(false)}>
      {current ? <AnimatePresence mode="wait"><motion.img layoutId={image===0 ? `product-image-${product.slug}` : undefined} key={current} src={current} alt={`${product.title}, view ${image + 1}`} className="absolute inset-0 h-full w-full object-cover" initial={{ opacity: 0 }} animate={{ opacity: 1, scale: zoom ? 1.7 : 1 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: .35 }, scale: { duration: .45, ease } }} style={{ transformOrigin: "var(--zoom-origin, 50% 50%)" }}/></AnimatePresence> : <div className="absolute inset-0 grid place-items-center p-10 text-center font-serif text-4xl text-plum/55">{product.title}</div>}
      <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-pearl/90 px-3 py-1.5 text-[9px] uppercase tracking-[.14em] text-plum">Move cursor to inspect</span>
    </motion.div>
    {images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto pb-1">{images.map((src, index) => <button key={src} type="button" onClick={() => setImage(index)} aria-label={`Show product image ${index + 1}`} aria-pressed={image === index} className={`h-20 w-16 shrink-0 overflow-hidden rounded-soft border-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid ${image === index ? "border-orchid" : "border-transparent opacity-70 hover:opacity-100"}`}><img src={src} alt="" className="h-full w-full object-cover"/></button>)}</div>}
    {product.video && <video src={product.video} muted loop playsInline controls preload="metadata" className="mt-4 w-full rounded-soft"/>}
  </div>;
}

function ProductLoading() { return <div aria-label="Loading product" className="mx-auto grid max-w-7xl animate-pulse gap-10 px-5 py-12 md:grid-cols-2 md:px-12"><div className="aspect-[4/5] rounded-soft bg-peach/70"/><div className="space-y-5 py-6"><div className="h-4 w-1/3 rounded-full bg-plum/10"/><div className="h-12 w-4/5 rounded-full bg-plum/10"/><div className="h-6 w-1/3 rounded-full bg-plum/10"/><div className="h-24 rounded-soft bg-plum/10"/></div></div>; }

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const cart = useCart();
  const [product, setProduct] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [variant, setVariant] = useState<any>(null);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setProduct(null); setVariant(null); setError("");
    fetch(`/api/products/${encodeURIComponent(slug)}`, { signal: controller.signal }).then((response) => response.ok ? response.json() : false).then((data) => { if (!controller.signal.aborted) setProduct(data || false); }).catch(() => { if (!controller.signal.aborted) setProduct(false); });
    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    if (!product?.category) return;
    const controller = new AbortController();
    fetch(`/api/products?category=${encodeURIComponent(product.category)}&limit=8`, { signal: controller.signal }).then((response) => response.json()).then((data) => { const items = Array.isArray(data) ? data : data.items; setRelated((items || []).filter((item: any) => item.id !== product.id).slice(0, 4)); }).catch(() => {});
    return () => controller.abort();
  }, [product]);

  const details = useMemo(() => product?.details && typeof product.details === "object" ? product.details : {}, [product]);
  if (product === false) return <Frame><main className="px-6 py-24 text-center"><h1 className="font-serif text-4xl">We couldn’t find that piece.</h1><Link href="/shop" className="mt-6 inline-block rounded-full bg-plum px-6 py-3 text-xs uppercase tracking-[.14em] text-pearl">Back to the shop</Link></main></Frame>;
  if (!product) return <Frame><ProductLoading/></Frame>;

  const available = (item: any) => product.madeToOrder || item.stock > 0;
  const addToBag = () => {
    if (!variant) { setError("Choose a size to continue."); return; }
    cart.add({ variantId: variant.id, title: product.title, size: variant.size, price: product.price, qty: 1, image: product.images?.[0] });
    setError(""); setAdded(true); window.setTimeout(() => setAdded(false), 1500);
  };
  const accordions = [
    ["Fabric", details.Fabric || product.fabric || "Ask a Niaa designer for the exact fabric details."],
    ["Work", details.Work || product.work || "Finished by hand in our Chennai atelier."],
    ["Care", details.Care || "Dry clean only. Store folded in a breathable fabric bag."],
    ["Delivery", details.Delivery || (product.madeToOrder ? `Made to order · allow ${product.leadDays || 14} days for completion.` : "Ready to ship. Delivery times depend on your location.")],
  ];

  return <Frame><main className="px-5 py-10 sm:px-8 md:px-16 md:py-16">
    <div className="mx-auto grid max-w-[1480px] items-start gap-8 md:grid-cols-[1.02fr_.88fr] md:gap-14 lg:gap-20">
      <Gallery product={product}/>
      <section className="self-start md:sticky md:top-24">
        <p className="text-[10px] font-medium uppercase tracking-[.22em] text-orchid">{product.category} · {product.madeToOrder ? `Made to order · ${product.leadDays || 14} days` : "Ready to ship"}</p>
        <h1 className="mt-3 font-serif text-4xl font-light leading-[1.04] sm:text-5xl md:text-6xl">{product.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3"><p className="text-xl">{inr(product.price)}</p>{product.comparePrice && <s className="text-sm text-plum/45">{inr(product.comparePrice)}</s>}{product.bestSeller && <span className="rounded-full bg-gold/25 px-3 py-1 text-[9px] uppercase tracking-[.12em]">Best seller</span>}</div>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-plum/75">{product.description}</p>
        {Array.isArray(product.colours) && product.colours.length > 0 && <div className="mt-5"><p className="text-[10px] uppercase tracking-[.14em]">Colours</p><div className="mt-2 flex gap-2">{product.colours.map((colour: string) => <span key={colour} title={colour} className="h-5 w-5 rounded-full border border-plum/15" style={{ backgroundColor: colour }}/>)}</div></div>}
        <fieldset className="mt-8"><legend className="text-[10px] font-medium uppercase tracking-[.18em]">Select size</legend><div className="mt-3 flex flex-wrap gap-2">{product.variants.map((item: any) => <button key={item.id} type="button" disabled={!available(item)} onClick={() => { setVariant(item); setError(""); }} aria-pressed={variant?.id === item.id} aria-label={`Size ${item.size}${item.stock > 0 ? `, ${item.stock} available` : product.madeToOrder ? ", made to order" : ", sold out"}`} className={`relative min-w-12 overflow-hidden rounded-full border px-4 py-2.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid disabled:cursor-not-allowed disabled:opacity-40 ${variant?.id === item.id ? "border-plum text-pearl" : "border-plum/25 hover:border-orchid"}`}>
          {variant?.id === item.id && <motion.span layoutId="product-size-highlight" className="absolute inset-0 bg-plum" transition={{ type: "spring", stiffness: 400, damping: 30 }}/>}
          <span className="relative">{item.size}</span>
        </button>)}</div></fieldset>
        {!product.madeToOrder && variant && variant.stock > 0 && variant.stock <= 3 && <p className="mt-3 text-xs text-orchid">Only {variant.stock} left in this size.</p>}
        {!product.madeToOrder && product.variants.every((item: any) => item.stock < 1) && <p className="mt-3 text-xs text-orchid">Currently sold out. Contact us for a made-to-order piece.</p>}
        <button data-magnetic type="button" onClick={addToBag} className="mt-7 w-full rounded-full bg-orchid px-6 py-4 text-[10px] font-medium uppercase tracking-[.2em] text-white shadow-[0_20px_50px_-20px_#B03A6F] transition hover:bg-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum"><AnimatePresence mode="wait"><motion.span key={added ? "added" : "add"} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: .2 }}>{added ? "Added to bag ✓" : "Add to bag"}</motion.span></AnimatePresence></button>
        <p role="alert" className="mt-2 min-h-5 text-sm text-orchid">{error}</p>
        <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP}?text=${encodeURIComponent(`Hi Niaa, I have a question about ${product.title}`)}`} className="mt-2 inline-block text-sm underline decoration-plum/30 underline-offset-4 hover:decoration-orchid focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">Speak to a designer</a>
        <div className="mt-8 divide-y divide-plum/10 border-y border-plum/10">{accordions.map(([title, body]) => <details key={title} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between font-serif text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">{title}<span aria-hidden="true" className="font-sans text-sm text-orchid transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 max-w-xl text-sm leading-relaxed text-plum/70">{body}</p></details>)}</div>
        <Reviews productId={product.id}/>
      </section>
    </div>
    {related.length > 0 && <section className="mx-auto mt-20 max-w-[1480px] border-t border-plum/10 pt-10"><div className="mb-7 flex items-end justify-between"><div><p className="text-[10px] uppercase tracking-[.2em] text-orchid">From this collection</p><h2 className="mt-1 font-serif text-3xl sm:text-4xl">You may also like</h2></div><Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="text-xs underline decoration-plum/30 underline-offset-4">View all</Link></div><div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{related.map((item, index) => <Card key={item.id} p={item} i={index}/>)}</div></section>}
  </main></Frame>;
}
