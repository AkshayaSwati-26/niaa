"use client";

import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import Nav from "./Nav";import {useMotionOK} from "@/lib/useMotionOK";import {REVEAL_EASE} from "@/lib/motion";
import LotusLine from "./LotusLine";
import { CornerOrnaments, KolamStrip, PetalRain } from "./Ornaments";

type Settings = Record<string, string | undefined>;
type Phase = "intro" | "focus" | "content" | "nav" | "soft" | "ready";
const ease = REVEAL_EASE;

function DecorativeCorners() {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
    {(["left-5 top-24", "right-5 top-24", "bottom-10 left-5", "bottom-10 right-5"] as const).map((position) => <svg key={position} viewBox="0 0 100 100" className={`absolute h-24 w-24 opacity-[.07] sm:h-32 sm:w-32 ${position}`} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M50 5v90M5 50h90M18 18l64 64M82 18 18 82M50 18c17 0 32 15 32 32S67 82 50 82 18 67 18 50s15-32 32-32Z" />
      <g fill="currentColor" stroke="none">{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={20 + (i % 4) * 20} cy={20 + Math.floor(i / 4) * 20} r="1.8" />)}</g>
    </svg>)}
  </div>;
}

function TempleEdge() {
  return <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-[14px] border-t border-[#D4B77A]/60 bg-[length:28px_14px] opacity-80" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='14' viewBox='0 0 28 14'%3E%3Cpath d='M0 7 7 1l7 6 7-6 7 6M0 8l7 5 7-5 7 5 7-5' fill='none' stroke='%23D4B77A' stroke-opacity='.6' stroke-width='.7'/%3E%3Ccircle cx='14' cy='7' r='1.2' fill='%23D4B77A' fill-opacity='.6'/%3E%3C/svg%3E\")" }} />;
}

export default function Hero({ settings }: { settings: Settings }) {
  const { lang, t } = useLang();
  const motionOK=useMotionOK();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timers = useRef<number[]>([]);
  const previousOverflow = useRef("");
  const [phase, setPhase] = useState<Phase>("ready");
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [videoReady, setVideoReady] = useState(false);
  const [inView, setInView] = useState(true);
  const tone: "light" | "dark" = settings.heroTone === "dark" ? "dark" : "light";
  const dark = tone === "dark";
  const videoSource = isMobile ? settings.heroVideoMobile : settings.heroVideo;
  const canPlayVideo = Boolean(videoSource && (!isMobile || settings.heroVideoMobile));
  const shouldPlay = videoReady && canPlayVideo && !reducedMotion && !saveData && inView && tabVisible;
  const phaseReady = phase === "ready";
  const navVisible = mounted && (phase === "nav" || phaseReady);
  const introShowing = mounted && ["intro", "focus", "content", "nav"].includes(phase);

  const unlockPage = () => {
    document.body.style.overflow = previousOverflow.current;
    window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: false }));
  };

  const skipIntro = () => {
    if (!timers.current.length) return;
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setPhase("ready");
    unlockPage();
  };

  useEffect(() => {
    setMounted(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setReducedMotion(reduced);
    setIsMobile(mobile);
    setSaveData(Boolean(connection?.saveData));
    setVideoReady(true);

    let seen = false;
    try { seen = sessionStorage.getItem("niaa_intro") === "1"; } catch { seen = true; }
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMedia = () => { setIsMobile(mobileQuery.matches); setReducedMotion(reducedQuery.matches); };
    mobileQuery.addEventListener("change", updateMedia);
    reducedQuery.addEventListener("change", updateMedia);
    if (reduced || seen) {
      setPhase("soft");
      const softTimer = window.setTimeout(() => setPhase("ready"), 600);
      return () => { window.clearTimeout(softTimer); mobileQuery.removeEventListener("change", updateMedia); reducedQuery.removeEventListener("change", updateMedia); };
    }

    setPhase("intro");
    const oldOverflow = document.body.style.overflow;
    previousOverflow.current = oldOverflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: true }));
    timers.current = [
      window.setTimeout(() => { try { sessionStorage.setItem("niaa_intro", "1"); } catch {} }, 0),
      window.setTimeout(() => setPhase("focus"), 1600),
      window.setTimeout(() => setPhase("content"), 2900),
      window.setTimeout(() => setPhase("nav"), 3550),
      window.setTimeout(() => { timers.current = []; setPhase("ready"); document.body.style.overflow = oldOverflow; window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: false })); }, 4000),
    ];
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && timers.current.length) skipIntro(); };
    window.addEventListener("keydown", onKey);
    return () => {
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
      document.body.style.overflow = oldOverflow;
      window.dispatchEvent(new CustomEvent("niaa:scroll-lock", { detail: false }));
      window.removeEventListener("keydown", onKey);
      mobileQuery.removeEventListener("change", updateMedia);
      reducedQuery.removeEventListener("change", updateMedia);
    };
    // Intro is deliberately once-per-mount; timers are cleaned up on navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.01 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    update();
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (shouldPlay) void video.play().catch(() => {});
    else video.pause();
  }, [shouldPlay]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);const section=sectionRef.current;if(!section)return;
    const media=gsap.matchMedia();
    media.add("(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",()=>{
      if(!motionOK)return;
      const context=gsap.context(()=>{const timeline=gsap.timeline({scrollTrigger:{trigger:section,start:"top top",end:"+=120%",pin:true,scrub:1,invalidateOnRefresh:true}});timeline.to(".hero-copy",{y:-64,opacity:0,ease:"none",duration:1},0);timeline.to(".hero-background",{scale:1.12,ease:"none",duration:1},0);timeline.to(".hero-veil",{opacity:.08,ease:"none",duration:1},0);section.querySelectorAll<HTMLElement>("[data-hero-depth]").forEach(layer=>timeline.to(layer,{y:()=>-window.innerHeight*.14*Number(layer.dataset.heroDepth||0),ease:"none",duration:1},0));const mouseLayers=gsap.utils.toArray<HTMLElement>("[data-hero-mouse]",section),setters=mouseLayers.map(layer=>gsap.quickTo(layer,"x",{duration:.45,ease:"power3.out"}));const move=(event:PointerEvent)=>setters.forEach((set,index)=>set((event.clientX/window.innerWidth-.5)*24*Number(mouseLayers[index].dataset.heroMouse||1)));const leave=()=>setters.forEach(set=>set(0));section.addEventListener("pointermove",move,{passive:true});section.addEventListener("pointerleave",leave,{passive:true});return()=>{section.removeEventListener("pointermove",move);section.removeEventListener("pointerleave",leave)}},section);
      requestAnimationFrame(()=>ScrollTrigger.refresh());return()=>context.revert();
    });return()=>media.revert();
  },[motionOK]);

  const headlineWords = ["Rooted", "in", "tradition,", "worn", "with", "grace."];
  const contentReady = phase === "content" || phase === "nav" || phaseReady;
  const focusPull = phase === "focus" || phase === "content" || phase === "nav" || phaseReady;

  return <>
    <section ref={sectionRef} aria-label="Niaa Boutique" data-bg-scene="#FBF6EE" className={`relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden ${dark ? "text-pearl" : "text-plum"}`}>
      <div aria-hidden="true" data-hero-depth="0.2" data-hero-mouse="0.2" className={`hero-background absolute inset-0 z-0 origin-center ${!reducedMotion ? "animate-hero-kenburns" : ""}`} style={{ animationPlayState: inView && tabVisible ? "running" : "paused", transform: "scale(1)", filter: focusPull ? "blur(0px) brightness(1)" : "blur(24px) brightness(.4)", transition: "filter 2.4s cubic-bezier(.22,1,.36,1), transform 1.4s cubic-bezier(.22,1,.36,1)" }}>
        {settings.heroImage ? <img src={settings.heroImage} alt="" width="2400" height="1600" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[linear-gradient(125deg,#FBF4EC_0%,#F7E4E4_48%,#F4D9DC_100%)]" />}
        {shouldPlay && <video ref={videoRef} key={videoSource} aria-hidden="true" tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" src={videoSource} poster={settings.heroImage} muted loop playsInline preload="metadata" />}
        <div aria-hidden="true" className="absolute inset-0 opacity-[.04] mix-blend-multiply" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.92' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.42'/%3E%3C/svg%3E\")" }} />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(59,19,48,.18)_100%)]" />
      </div>
      <div aria-hidden="true" className={`hero-veil absolute inset-0 z-[1] ${dark ? "bg-plum/55" : "bg-pearl/70"}`} />
      <LotusLine depth="0.35" className="absolute left-1/2 top-1/2 z-[1] w-[min(76vw,900px)] -translate-x-1/2 -translate-y-1/2 mix-blend-multiply" />
      <CornerOrnaments />
      <PetalRain count={10} />
      <motion.div className="hero-copy relative z-[2] mx-auto flex min-h-[100svh] w-full max-w-[1500px] flex-col items-center justify-center px-5 pb-20 pt-28 text-center sm:px-8 sm:pt-32" animate={contentReady ? { opacity: 1, y: 0 } : phase === "soft" ? { opacity: 0, y: 12 } : { opacity: 1, y: 0 }} transition={{ duration: .7, ease }}>
        <motion.div animate={contentReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }} transition={{ duration: .7, delay: .04 }} className="mb-5 flex items-center gap-3 text-[10px] font-medium uppercase sm:mb-7 sm:gap-4 sm:text-xs">
          <span aria-hidden="true" className="h-px w-8 bg-gradient-to-r from-transparent to-gold sm:w-14"/><p className={`${dark ? "text-lightGold" : "text-deepGold"} ${lang === "ta" ? "tracking-normal font-[var(--tamil)]" : "tracking-[.3em]"}`}>{lang === "ta" ? "சென்னையின் கைவினை, உங்களுக்காக" : "Chennai craftsmanship, made personal"}</p><span aria-hidden="true" className="h-px w-8 bg-gradient-to-l from-transparent to-gold sm:w-14"/>
        </motion.div>
        <h1 className={`${dark ? "lux-heading-on-dark" : "lux-heading"} max-w-[1200px] font-serif text-[clamp(2.75rem,7vw,7.5rem)] font-light leading-[1.02] tracking-[-.035em] [text-wrap:balance]`}>
          <span className="block">{headlineWords.slice(0, 3).map((word, index) => <motion.span key={word} className="mr-[.22em] inline-block overflow-hidden align-bottom pb-[.04em]" animate={contentReady ? { y: 0, opacity: 1 } : { y: "110%", opacity: 0 }} transition={{ duration: .85, delay: index * .08, ease }}>{word}</motion.span>)}</span>
          <span className="block italic">{headlineWords.slice(3).map((word, index) => <motion.span key={word} className={`mr-[.22em] inline-block overflow-hidden align-bottom pb-[.04em] ${dark ? "shimmer-dark" : "shimmer"}`} animate={contentReady ? { y: 0, opacity: 1 } : { y: "110%", opacity: 0 }} transition={{ duration: .85, delay: .24 + index * .08, ease }}>{word}</motion.span>)}</span>
        </h1>
        <motion.p animate={contentReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ duration: .8, delay: .3 }} className={`mt-6 max-w-[660px] text-sm leading-relaxed sm:mt-8 sm:text-base md:text-lg ${dark ? "text-pearl/90" : "text-plum/90"}`}>
          {settings.heroSub || "Handcrafted Aari blouses, sarees and couture, made for you in Chennai."}
        </motion.p>
        <motion.div animate={contentReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ duration: .8, delay: .45 }} className="mt-7 flex flex-col items-center gap-5 sm:mt-9 sm:flex-row sm:gap-8">
          <a data-magnetic href="#new-arrivals" className="inline-flex min-h-12 items-center justify-center rounded-full bg-wine px-8 py-4 text-[10px] font-medium uppercase tracking-[.17em] text-pearl shadow-[0_16px_45px_-20px_#4A1230] transition hover:bg-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">{t("Explore collections")}</a>
          <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP || "91XXXXXXXXXX"}?text=${encodeURIComponent("Hi Niaa, I'd like to speak with a designer.")}`} className="btn-gold inline-flex min-h-12 items-center justify-center rounded-full px-7 py-3 text-[10px] font-medium uppercase tracking-[.17em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">Speak to a designer</a>
        </motion.div>
      </motion.div>

      <div aria-hidden="true" className={`absolute bottom-5 left-1/2 z-[3] flex -translate-x-1/2 flex-col items-center gap-2 text-[9px] uppercase tracking-[.24em] ${dark ? "text-pearl/80" : "text-plum/75"}`}>
        <span>Scroll</span><span className="h-7 w-px origin-top animate-scroll-cue bg-[#D4B77A]" />
      </div>
      <KolamStrip className="absolute inset-x-0 bottom-0 z-[10]" />

      <AnimatePresence>
        {introShowing && <motion.div key="stitch-intro" aria-hidden="true" className="fixed inset-0 z-[100] grid place-items-center bg-plum" initial={{ opacity: 1 }} animate={{ opacity: introShowing ? 1 : 0 }} exit={{ opacity: 0 }} transition={{ duration: .4, ease }}>
          <div className="flex flex-col items-center"><LotusLine className="w-[min(76vw,420px)]" /><motion.img src="/brand/niaa-logo.png" alt="" initial={{ opacity: 0, y: 12, scale: .94 }} animate={{ opacity: introShowing ? 1 : 0, y: introShowing ? 0 : -8, scale: 1 }} transition={{ duration: .65, delay: .3, ease }} className="-mt-12 w-[min(42vw,210px)] drop-shadow-[0_8px_30px_rgba(241,223,166,.24)]" /><motion.span initial={{ opacity: 0 }} animate={{ opacity: introShowing ? 1 : 0 }} transition={{ duration: .6, delay: .45 }} className="-mt-2 text-[9px] uppercase tracking-[.34em] text-lightGold/90">Handcrafted in Chennai</motion.span></div>
        </motion.div>}
      </AnimatePresence>
      {introShowing && <button type="button" onClick={skipIntro} className="fixed bottom-6 left-1/2 z-[101] -translate-x-1/2 rounded-full px-4 py-2 text-[10px] uppercase tracking-[.22em] text-pearl/80 underline decoration-gold/60 underline-offset-4 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">Skip intro</button>}
    </section>
    <Nav visible={navVisible} tone={tone} whatsapp={settings.whatsapp} shippingThreshold={settings.shippingThreshold} />
  </>;
}
