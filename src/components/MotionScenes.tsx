"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionOK } from "@/lib/useMotionOK";
import { REVEAL_GSAP_EASE, WIPE_GSAP_EASE } from "@/lib/motion";

const colors = ["#FBF6EE", "#F4D3D6", "#F1E4CF", "#4A1230", "#FBF6EE"];
export default function MotionScenes() {
  const motionOK = useMotionOK();
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const motionOff=new URLSearchParams(location.search).get("motion")==="off";
    const sweepTargets=motionOK&&!motionOff?Array.from(document.querySelectorAll<HTMLElement>(".gold-rule,.soft-divider")):[];
    const sweepObserver=sweepTargets.length?new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle("is-visible",entry.isIntersecting)),{threshold:.01}):null;
    sweepTargets.forEach(node=>sweepObserver?.observe(node));
    const context = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        if (!motionOK || new URLSearchParams(location.search).get("motion") === "off") return;
        const tint = document.querySelector<HTMLElement>("[data-scene-tint]");
        if (!tint) return;
        document.querySelectorAll<HTMLElement>("[data-bg-scene]").forEach((section, index) => {
          const color = section.dataset.bgScene || colors[Math.min(index, colors.length - 1)];
          gsap.to(tint, { backgroundColor: color, ease: "none", scrollTrigger: { trigger: section, start: "top 75%", end: "bottom 25%", scrub: 0.8, invalidateOnRefresh: true } });
        });
        const wipes = gsap.utils.toArray<HTMLElement>("[data-motion-wipe]");
        wipes.forEach((element) => gsap.fromTo(element, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.9, ease: WIPE_GSAP_EASE, scrollTrigger: { trigger: element, start: "top 82%", once: true } }));
        const images = gsap.utils.toArray<HTMLElement>("[data-image-reveal]");
        images.forEach((element) => { gsap.set(element,{clipPath:"inset(100% 0 0 0)"});gsap.to(element,{clipPath:"inset(0% 0 0 0)",duration:1,ease:REVEAL_GSAP_EASE,scrollTrigger:{trigger:element,start:"top 85%",once:true}});const image=element.querySelector<HTMLElement>("img");if(image)gsap.fromTo(image,{scale:1.3},{scale:1,duration:1.1,ease:REVEAL_GSAP_EASE,scrollTrigger:{trigger:element,start:"top 85%",once:true}}); });
        const tiles = gsap.utils.toArray<HTMLElement>("[data-tilt-in]");
        tiles.forEach((element) => gsap.fromTo(element, { rotateX: 14, scale: 0.94, opacity: 0.6, transformPerspective: 1000, transformOrigin: "center bottom" }, { rotateX: 0, scale: 1, opacity: 1, ease: REVEAL_GSAP_EASE, scrollTrigger: { trigger: element, start: "top 88%", end: "center 55%", scrub: 0.7 } }));
      });
      return () => mm.revert();
    });
    const refresh = () => ScrollTrigger.refresh();
    void document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh, { once: true });
    document.addEventListener("load", refresh, true);
    return () => { context.revert(); window.removeEventListener("load", refresh); document.removeEventListener("load", refresh, true);sweepObserver?.disconnect(); };
  }, [motionOK]);
  return <div data-scene-tint aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] opacity-[.07] mix-blend-multiply" />;
}
