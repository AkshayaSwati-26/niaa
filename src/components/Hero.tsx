"use client";

import { motion, useReducedMotion } from "framer-motion";
import HomeReloadPreloader from "./HomeReloadPreloader";
import { useLang } from "@/lib/i18n";
import Nav from "./Nav";
import { PetalRain } from "./Ornaments";
import { REVEAL_EASE } from "@/lib/motion";

type Settings = Record<string, string | undefined>;
const HERO_IMAGE = "/hero/radiant-lotus-bridal-dream.webp";

export default function Hero({ settings }: { settings: Settings }) {
  const { lang, t } = useLang();
  const reducedMotion = useReducedMotion();
  const entrance = reducedMotion ? { duration: 0 } : { duration: 0.95, ease: REVEAL_EASE };
  const tone: "light" | "dark" = settings.heroTone === "dark" ? "dark" : "light";
  const dark = tone === "dark";

  return <>
    <HomeReloadPreloader />
    <section aria-label="Niaa Boutique" className={`relative isolate flex min-h-[100svh] items-center overflow-hidden ${dark ? "text-pearl" : "text-plum"}`}>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 z-0"
        initial={reducedMotion ? false : { opacity: 0, scale: 1.035 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 1.25, ease: REVEAL_EASE }}
      >
        <img
          src={HERO_IMAGE}
          alt=""
          width="1672"
          height="941"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </motion.div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#fff5eb]/90 via-[#fff5eb]/62 to-transparent md:w-[76%]" />
      <PetalRain count={8} />

      <motion.div
        className="relative z-[2] mx-auto flex min-h-[100svh] w-full max-w-[1500px] items-end px-5 pb-24 pt-32 sm:px-8 md:items-center md:pb-16"
        initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...entrance, delay: reducedMotion ? 0 : 0.2 }}
      >
        <div className="w-full max-w-[32rem] rounded-[1.75rem] border border-white/60 bg-[#fff8f0]/78 p-5 shadow-[0_24px_70px_-44px_rgba(59,19,48,.55)] backdrop-blur-sm sm:p-8 md:bg-[#fff8f0]/65">
          <div className="mb-4 flex items-center gap-3 text-[10px] font-medium uppercase sm:mb-6 sm:text-xs">
            <span aria-hidden="true" className="h-px w-8 bg-gold sm:w-14" />
            <p className={lang === "ta" ? "font-[var(--tamil)] tracking-normal" : "tracking-[.25em] text-deepGold"}>
              {lang === "ta" ? "சென்னையின் கைவினை, உங்களுக்காக" : "Chennai craftsmanship, made personal"}
            </p>
          </div>
          <h1 className={`max-w-[11ch] font-serif text-[clamp(2.8rem,6.4vw,5.8rem)] font-light leading-[.98] tracking-[-.035em] ${dark ? "text-plum" : "text-wine"}`}>
            Rooted in tradition, <span className="italic shimmer">worn with grace.</span>
          </h1>
          <p className="mt-5 max-w-[32rem] text-sm leading-relaxed text-plum/90 sm:mt-6 sm:text-base md:text-lg">
            {settings.heroSub || "Handcrafted Aari blouses, sarees and couture, made for you in Chennai."}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-5">
            <a data-magnetic href="#new-arrivals" className="inline-flex min-h-12 items-center justify-center rounded-full bg-wine px-7 py-3 text-[10px] font-medium uppercase tracking-[.17em] text-pearl shadow-[0_16px_45px_-20px_#4A1230] transition hover:bg-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
              {t("Explore collections")}
            </a>
            <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP || "91XXXXXXXXXX"}?text=${encodeURIComponent("Hi Niaa, I'd like to speak with a designer.")}`} className="inline-flex min-h-12 items-center justify-center rounded-full border border-gold bg-white/55 px-7 py-3 text-[10px] font-medium uppercase tracking-[.17em] text-wine transition hover:bg-white/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
              Speak to a designer
            </a>
          </div>
        </div>
      </motion.div>

      <div aria-hidden="true" className={`pointer-events-none absolute bottom-5 left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center gap-2 text-[9px] uppercase tracking-[.24em] ${dark ? "text-pearl/90" : "text-wine/85"}`}>
        <span>Scroll</span><span className="h-7 w-px origin-top animate-scroll-cue bg-[#D4B77A]" />
      </div>
    </section>
    <Nav visible tone={tone} whatsapp={settings.whatsapp} shippingThreshold={settings.shippingThreshold} />
  </>;
}
