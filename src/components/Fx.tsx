"use client";

import { useEffect } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

function Progress() {
  const { scrollYProgress } = useScroll();
  const scale = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-[96] h-[2px] origin-left bg-gradient-to-r from-orchid via-gold to-orchid" style={{ scaleX: scale }} />;
}

export default function Fx() {
  useEffect(() => {
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (!matchMedia("(pointer:fine)").matches || matchMedia("(prefers-reduced-motion:reduce)").matches || new URLSearchParams(location.search).get("motion")==="off" || navigator.hardwareConcurrency <= 4 || (device.deviceMemory ?? 8) <= 4 || device.connection?.saveData) return;
    let current: HTMLElement | null = null;
    let frame = 0;
    let pending: MouseEvent | null = null;
    const move = (event: MouseEvent) => {
      pending = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
      frame = 0;
      if (!pending) return;
      const { clientX, clientY } = pending;
      const target = pending.target as HTMLElement;
      const magnetic = target.closest?.("[data-magnetic]") as HTMLElement | null;
      const spot = target.closest?.(".spot") as HTMLElement | null;
      if (current && current !== magnetic) { current.style.translate = "0 0"; current = null; }
      if (magnetic) { const rect = magnetic.getBoundingClientRect(); magnetic.style.translate = `${(clientX - rect.left - rect.width / 2) * .28}px ${(clientY - rect.top - rect.height / 2) * .35}px`; current = magnetic; }
      if (spot) { const rect = spot.getBoundingClientRect(); spot.style.setProperty("--mx", `${clientX - rect.left}px`); spot.style.setProperty("--my", `${clientY - rect.top}px`); }
      pending = null;
      });
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => { window.removeEventListener("mousemove", move); if (frame) cancelAnimationFrame(frame); };
  }, []);
  return <Progress />;
}
