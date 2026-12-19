"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { WIPE_DURATION, WIPE_EASE } from "@/lib/motion";

const calmRoute = (path: string) => /^\/(shop|product|cart|checkout|account|track|order|wishlist|admin|policies|book)(\/|$)/.test(path);
let lastPathname: string | null = null;
export default function T({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [covered, setCovered] = useState(false);
  const [debugOff, setDebugOff] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  useEffect(() => { setDebugOff(new URLSearchParams(window.location.search).get("motion") === "off"); }, []);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = new URL(link.href, location.href);
      if (target.origin === location.origin && target.pathname !== location.pathname) {
        setRouteLoading(true);
        window.setTimeout(() => setRouteLoading(false), 2500);
      }
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  useEffect(() => {
    if (lastPathname === pathname) return;
    if (lastPathname === null) { lastPathname = pathname; return; }
    lastPathname = pathname;
    setRouteLoading(false);
    setCovered(!calmRoute(pathname) && !reduced && !debugOff);
    window.dispatchEvent(new CustomEvent("niaa:route-change"));
    const timer = window.setTimeout(() => setCovered(false), calmRoute(pathname) || reduced || debugOff ? 200 : Math.min(450, WIPE_DURATION * 1000));
    return () => window.clearTimeout(timer);
  }, [pathname, reduced, debugOff]);
  const wipe = !calmRoute(pathname) && !reduced && !debugOff;
  return <>
    <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left bg-gradient-to-r from-orchid via-gold to-orchid transition-transform duration-200 ${routeLoading ? "scale-x-75 opacity-100" : "scale-x-0 opacity-0"}`} />
    {wipe && <motion.div aria-hidden="true" className="page-curtain pointer-events-none fixed inset-0 z-[90] overflow-hidden bg-wine" initial={false} animate={{ scaleY: covered ? 1 : 0 }} transition={{ duration: WIPE_DURATION, ease: WIPE_EASE }} style={{ transformOrigin: "bottom" }}><span className="page-curtain-edge" /><div className="absolute inset-0 grid place-content-center justify-items-center"><motion.div initial={{ opacity: 0, y: 14, scale: .92 }} animate={{ opacity: covered ? 1 : 0, y: covered ? 0 : -10, scale: covered ? 1 : 1.04 }} transition={{ duration: .35, delay: covered ? .08 : 0 }} className="flex flex-col items-center"><span className="mb-1 block w-[min(48vw,320px)]"><img src="/brand/niaa-logo.png" alt="" className="h-auto w-full object-contain drop-shadow-[0_8px_30px_rgba(241,223,166,.25)]" /></span><span className="text-[9px] uppercase tracking-[.32em] text-lightGold/90">Handcrafted in Chennai</span></motion.div></div></motion.div>}
    <div key={pathname}>{children}</div>
  </>;
}
