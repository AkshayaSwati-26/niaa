"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import HomeReloadPreloader from "./HomeReloadPreloader";
import Nav from "./Nav";
import { PetalRain } from "./Ornaments";
import { REVEAL_EASE } from "@/lib/motion";

type Settings = Record<string, string | undefined>;
const HERO_IMAGE = "/hero/radiant-lotus-bridal-dream.webp";
const HERO_VIDEO = "/hero/hf_20261230_084205_cad06f2d-5beb-4f96-87d8-d4e5ecf26fb7.mp4";

export default function Hero({ settings }: { settings: Settings }) {
  const [videoEnded, setVideoEnded] = useState(false);
  const reducedMotion = useReducedMotion();
  const entrance = reducedMotion ? { duration: 0 } : { duration: 0.95, ease: REVEAL_EASE };
  const tone: "light" | "dark" = settings.heroTone === "dark" ? "dark" : "light";

  return <>
    <HomeReloadPreloader />
    <section aria-label="Niaa Boutique" className="relative isolate flex min-h-[100svh] items-center overflow-hidden text-plum">
      <video
        aria-hidden="true"
        autoPlay
        muted
        playsInline
        preload="auto"
        poster={HERO_IMAGE}
        src={HERO_VIDEO}
        onEnded={() => setVideoEnded(true)}
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />
      <PetalRain count={8} enabled={videoEnded} repeat={false} />

      <motion.div
        className="relative z-[2] mx-auto flex min-h-[100svh] w-full max-w-[1500px] items-center px-6 pb-24 pt-36 sm:px-10 md:px-16 lg:px-20"
        initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...entrance, delay: reducedMotion ? 0 : 0.2 }}
      >
        <div className="max-w-3xl">
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...entrance, delay: reducedMotion ? 0 : 0.35 }}
            className="mb-5 text-[10px] font-medium uppercase tracking-[.25em] text-deepGold sm:mb-7 sm:text-xs"
          >
            Chennai · Since 2012
          </motion.p>
          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 22, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ ...entrance, delay: reducedMotion ? 0 : 0.48 }}
            className="lux-heading max-w-[13ch] font-serif text-[clamp(3rem,7.2vw,6.9rem)] font-light leading-[.91] tracking-[-.035em] drop-shadow-[0_2px_16px_rgba(255,248,240,.28)]"
          >
            Designed with you. <span className="shimmer italic">Embroidered by hand.</span>
          </motion.h1>
          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...entrance, delay: reducedMotion ? 0 : 0.68 }}
            className="mt-6 max-w-[42rem] text-base leading-relaxed text-plum sm:mt-8 sm:text-lg md:text-xl"
            style={{ textShadow: "0 1px 12px rgba(255,248,240,.45)" }}
          >
            Bridal blouses, Aari work, Kurtis, Kidswear by Nivetha Arunkumar, made in Chennai and shipped worldwide.
          </motion.p>
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...entrance, delay: reducedMotion ? 0 : 0.82 }}
            className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:items-center sm:gap-5"
          >
            <a data-magnetic href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP || "91XXXXXXXXXX"}?text=${encodeURIComponent("Hi Niaa, I'd like to discuss a custom design.")}`} className="inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-wine via-orchid to-wine px-8 py-3 text-[10px] font-medium uppercase tracking-[.17em] text-pearl shadow-[0_16px_45px_-20px_#4A1230] transition hover:-translate-y-0.5 hover:shadow-[0_18px_48px_-18px_#4A1230] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
              Custom Design
            </a>
            <a href="#collections" className="inline-flex min-h-12 items-center justify-center rounded-full border border-deepGold bg-[#fff8f0]/20 px-8 py-3 text-[10px] font-medium uppercase tracking-[.17em] text-wine shadow-[0_3px_16px_rgba(255,248,240,.18)] transition hover:-translate-y-0.5 hover:bg-[#fff8f0]/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
              Explore the collection
            </a>
          </motion.div>
        </div>
      </motion.div>

      <div aria-hidden="true" className="pointer-events-none absolute bottom-5 left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center gap-2 text-[9px] uppercase tracking-[.24em] text-wine/85">
        <span>Scroll</span><span className="h-7 w-px origin-top animate-scroll-cue bg-[#D4B77A]" />
      </div>
    </section>
    <Nav visible tone={tone} whatsapp={settings.whatsapp} shippingThreshold={settings.shippingThreshold} />
  </>;
}
