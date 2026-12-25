"use client";

import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { BrandMark } from "./Brand";import {REVEAL_EASE} from "@/lib/motion";

type NavProps = { visible: boolean; tone: "light" | "dark"; whatsapp?: string; shippingThreshold?: string; heroGlass?: boolean };

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold";

export default function Nav({ visible, tone, whatsapp, shippingThreshold, heroGlass = false }: NavProps) {
  const cart = useCart();
  const { t, lang, toggle } = useLang();
  const { scrollY } = useScroll();
  const previous = useRef(0);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useMotionValueEvent(scrollY, "change", (value) => {
    setScrolled(value > 80);
    if (value < 80) setHidden(false);
    else if (value > previous.current + 2) setHidden(true);
    else if (value < previous.current - 2) setHidden(false);
    previous.current = value;
  });

  useEffect(() => {
    if (!menuOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: true }));
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = oldOverflow; window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: false })); window.removeEventListener("keydown", key); };
  }, [menuOpen]);

  const solid = scrolled;
  const textTone = solid || tone === "light" ? "text-plum" : "text-pearl";
  const links = [["Shop", "/shop"], ["Bridal", "/bridal"], ["Story", "/story"]];
  const freeShipping = shippingThreshold || process.env.NEXT_PUBLIC_FREE_SHIPPING_ABOVE || "₹5,000";
  const bookingNumber = whatsapp || process.env.NEXT_PUBLIC_WHATSAPP;
  const bookingUrl = bookingNumber ? `https://wa.me/${bookingNumber}?text=Hi%20Niaa%2C%20I%27d%20like%20a%20personal%20designer.` : null;

  return <>
    <motion.header
      initial={false}
      animate={{ opacity: visible ? 1 : 0, y: visible && !hidden ? 0 : -24 }}
      transition={{ duration: visible ? .55 : .28, ease: REVEAL_EASE }}
      aria-hidden={!visible}
      className={`fixed z-40 transition-[background-color,border-color,backdrop-filter] duration-500 ${heroGlass && !solid ? "inset-x-4 top-4 rounded-full border border-white/60 bg-[#ffe9d2]/50 text-plum shadow-[0_8px_32px_#885b3826] backdrop-blur-xl sm:inset-x-8 sm:top-6" : `inset-x-0 top-0 ${solid ? "border-b border-gold/40 bg-pearl/90 text-plum shadow-sm backdrop-blur-xl" : `border-b border-transparent bg-transparent ${textTone}`}`}`}
      style={{ visibility: visible && !hidden ? "visible" : "hidden", pointerEvents: visible && !hidden ? "auto" : "none" }}
    >
      {(!heroGlass || solid) && <div className="flex h-7 items-center justify-center gap-2 bg-wine px-3 text-[9px] font-medium uppercase tracking-[.14em] text-pearl sm:h-8 sm:text-[10px] sm:tracking-[.2em]">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 text-lightGold" fill="none" stroke="currentColor" strokeWidth="1"><path d="M12 20C8 16 5 13 5 9a3 3 0 0 1 5-2 3 3 0 0 1 5 0 3 3 0 0 1 5 2c0 4-4 8-8 11Z"/><path d="M12 7v13M8 11c2 0 3 1 4 3m4-3c-2 0-3 1-4 3"/></svg>
        <span>Complimentary shipping on orders above {freeShipping}</span>
      </div>}
      <div className="mx-auto flex h-[4.75rem] max-w-[1920px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <BrandMark priority className={heroGlass ? "h-14 w-[6.8rem] sm:w-[7.5rem]" : "h-11 w-[6.25rem] rounded-xl bg-pearl/25 px-1.5 backdrop-blur-sm"} />
        <nav aria-label="Main navigation" className={`absolute hidden items-center xl:flex ${heroGlass && !solid ? "left-[29%] gap-10" : "left-1/2 -translate-x-1/2 gap-9"}`}>
          {links.map(([label, href]) => <Link key={href} href={href} className={`uppercase transition-opacity hover:opacity-60 ${heroGlass && !solid ? "text-[13px] tracking-[.09em]" : "text-[11px] tracking-[.18em]"} ${focus}`}>{t(label)}</Link>)}
        </nav>
        <div className={`hidden items-center xl:flex ${heroGlass && !solid ? "gap-5" : "gap-4"}`}>
          <button onClick={toggle} className={`whitespace-nowrap text-xs tracking-normal ${focus}`} aria-label="Switch language">
            {lang === "en" ? <>EN <span aria-hidden="true">|</span> <span className="font-[var(--tamil)] tracking-normal">தமிழ்</span></> : <><span className="font-[var(--tamil)] tracking-normal">தமிழ்</span> <span aria-hidden="true">|</span> EN</>}
          </button>
          <Link href="/wishlist" className={`uppercase ${heroGlass && !solid ? "text-xs tracking-[.08em]" : "text-[10px] tracking-[.16em]"} ${focus}`}>{t("Wishlist")}</Link>
          <Link href="/account" className={`uppercase ${heroGlass && !solid ? "text-xs tracking-[.08em]" : "text-[10px] tracking-[.16em]"} ${focus}`}>{t("Account")}</Link>
          <Link href="/cart" className={`uppercase ${heroGlass && !solid ? "text-xs tracking-[.08em]" : "text-[10px] tracking-[.16em]"} ${focus}`} aria-label={`${t("Bag")}, ${cart.count} items`}>{t("Bag")} <span aria-live="polite">({cart.count})</span></Link>
          {bookingUrl ? <a href={bookingUrl} className={`rounded-full border px-4 py-2.5 text-[10px] font-medium uppercase tracking-[.14em] transition hover:bg-plum hover:text-pearl ${heroGlass && !solid ? "border-wine bg-wine text-pearl" : "border-current/40"} ${focus}`}>Book a designer</a> : <Link href="/book" className={`rounded-full border px-4 py-2.5 text-[10px] font-medium uppercase tracking-[.14em] transition hover:bg-plum hover:text-pearl ${heroGlass && !solid ? "border-wine bg-wine text-pearl" : "border-current/40"} ${focus}`}>Book a designer</Link>}
        </div>
        <div className="flex items-center gap-3 xl:hidden">
          <Link href="/cart" className={`text-[10px] uppercase tracking-[.1em] ${focus}`} aria-label={`${t("Bag")}, ${cart.count} items`}>{t("Bag")} ({cart.count})</Link>
          <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="home-mobile-menu" onClick={() => setMenuOpen((open) => !open)} className={`grid h-10 w-10 place-items-center rounded-full border border-current/40 text-xl ${focus}`}><span aria-hidden="true">{menuOpen ? "×" : "☰"}</span></button>
        </div>
      </div>
    </motion.header>
    <AnimatePresence>
      {menuOpen && <motion.div id="home-mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex flex-col justify-center bg-plum px-8 text-pearl xl:hidden">
        <button className={`absolute right-6 top-5 grid h-11 w-11 place-items-center rounded-full border border-pearl/40 text-2xl ${focus}`} onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button>
        <nav className="grid gap-3" aria-label="Mobile navigation">
          {links.map(([label, href], index) => <motion.div key={href} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .08 }}><Link onClick={() => setMenuOpen(false)} href={href} className={`font-serif text-5xl ${focus}`}>{t(label)}</Link></motion.div>)}
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .24 }} className="mt-8 grid gap-5 border-t border-gold/30 pt-7">
            <Link onClick={() => setMenuOpen(false)} href="/wishlist" className={`text-sm uppercase tracking-[.18em] ${focus}`}>{t("Wishlist")}</Link>
            <Link onClick={() => setMenuOpen(false)} href="/account" className={`text-sm uppercase tracking-[.18em] ${focus}`}>{t("Account")}</Link>
            <button onClick={toggle} className={`w-fit text-sm tracking-normal ${focus}`} aria-label="Switch language"><span className="font-[var(--tamil)] tracking-normal">EN | தமிழ்</span></button>
            {bookingUrl ? <a onClick={() => setMenuOpen(false)} href={bookingUrl} className={`w-fit rounded-full border border-pearl/60 px-6 py-3 text-xs uppercase tracking-[.18em] ${focus}`}>Book a designer</a> : <Link onClick={() => setMenuOpen(false)} href="/book" className={`w-fit rounded-full border border-pearl/60 px-6 py-3 text-xs uppercase tracking-[.18em] ${focus}`}>Book a designer</Link>}
          </motion.div>
        </nav>
      </motion.div>}
    </AnimatePresence>
  </>;
}
