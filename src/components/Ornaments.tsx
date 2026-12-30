"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export function CornerOrnaments({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`kolam-corner pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}>
    <span className="absolute left-3 top-3 h-16 w-16 bg-contain bg-left-top bg-no-repeat sm:left-6 sm:top-6 sm:h-20 sm:w-20" />
    <span className="absolute right-3 top-3 h-16 w-16 -scale-x-100 bg-contain bg-left-top bg-no-repeat sm:right-6 sm:top-6 sm:h-20 sm:w-20" />
    <span className="absolute bottom-3 left-3 h-16 w-16 -scale-y-100 bg-contain bg-left-top bg-no-repeat sm:bottom-6 sm:left-6 sm:h-20 sm:w-20" />
    <span className="absolute bottom-3 right-3 h-16 w-16 -scale-x-100 -scale-y-100 bg-contain bg-left-top bg-no-repeat sm:bottom-6 sm:right-6 sm:h-20 sm:w-20" />
  </div>;
}

export function KolamStrip({ thin = false, className = "" }: { thin?: boolean; className?: string }) {
  return <div aria-hidden="true" className={`kolam-strip pointer-events-none w-full ${thin ? "h-4" : "h-8"} ${className}`} />;
}

export function GoldRule({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`gold-rule ${className}`}><span /></div>;
}

const positions = [8, 19, 31, 43, 56, 68, 79, 91, 14, 37, 63, 86];

export function PetalRain({ count = 10, enabled = true, repeat = true }: { count?: number; enabled?: boolean; repeat?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [reduced, setReduced] = useState(false);
  const amount = Math.max(0, Math.min(12, count));

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReduced(query.matches);
    updateMotion();
    query.addEventListener("change", updateMotion);
    let inView = false;
    const update = () => setActive(enabled && inView && document.visibilityState === "visible" && !query.matches);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }, { threshold: 0.01 });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    update();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); query.removeEventListener("change", updateMotion); };
  }, [enabled]);

  if (reduced) return null;
  return <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
    {Array.from({ length: amount }, (_, index) => <motion.svg key={index} viewBox="0 0 28 38" className="absolute top-[-6%] h-4 w-3.5 sm:h-5 sm:w-4" style={{ left: `${positions[index]}%` }} initial={false} animate={active ? { y: [0, "112vh"], x: [0, index % 2 ? 26 : -22, 0], rotate: [0, index % 2 ? 230 : -210], opacity: [0, .72, .45, 0] } : { opacity: 0 }} transition={active ? { duration: 14 + (index % 4) * 2, delay: (index % 6) * 1.35, repeat: repeat ? Infinity : 0, ease: "linear" } : { duration: .3 }}>
      <path d="M14 1C24 7 27 17 14 37C1 17 4 7 14 1Z" fill="#F4D3D6" stroke="#C9A24B" strokeWidth=".7" />
    </motion.svg>)}
  </div>;
}
