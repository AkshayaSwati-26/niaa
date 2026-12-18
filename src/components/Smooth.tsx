"use client";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";

export default function Smooth({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).get("motion") === "off") return;
    let instance: { scrollTo: (target: string | number, options?: object) => void; raf: (time: number) => void; start: () => void; stop: () => void; destroy: () => void } | undefined;
    let canceled = false;
    let frame = 0;
    const raf = (time: number) => { instance?.raf(time); frame = requestAnimationFrame(raf); };
    const anchors = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[href^='#']");
      if (link?.hash.length) {
        const target = document.querySelector(link.hash);
        if (!target) return;
        event.preventDefault();
        if (instance) instance.scrollTo(link.hash, { offset: -20, duration: 1.2 });
        else target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    const lock = (event: Event) => (event as CustomEvent<boolean>).detail ? instance?.stop() : instance?.start();
    const route = () => instance?.scrollTo(0, { immediate: true });
    document.addEventListener("click", anchors);
    window.addEventListener("niaa:scroll-lock", lock);
    window.addEventListener("niaa:route-change", route);
    const start = () => import("lenis").then(({ default: Lenis }) => {
      if (canceled) return;
      instance = new Lenis({ lerp: .09 });
      if (document.body.style.overflow === "hidden") instance.stop();
      frame = requestAnimationFrame(raf);
    }).catch(() => {});
    const idle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 1500 }) : globalThis.setTimeout(start, 850);
    return () => {
      canceled = true;
      if (frame) cancelAnimationFrame(frame);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle as number); else clearTimeout(idle as number);
      document.removeEventListener("click", anchors);
      window.removeEventListener("niaa:scroll-lock", lock);
      window.removeEventListener("niaa:route-change", route);
      instance?.destroy();
    };
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
