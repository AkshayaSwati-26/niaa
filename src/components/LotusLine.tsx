"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";

const rows = [
  { count: 5, length: 164, width: 68, spread: 48 },
  { count: 7, length: 132, width: 58, spread: 72 },
  { count: 9, length: 106, width: 48, spread: 92 },
];
const ease = [.22, 1, .36, 1] as const;

function petalPath(length: number, width: number) {
  return `M 0 0 C ${-width * .5} ${-length * .17}, ${-width * .58} ${-length * .72}, 0 ${-length} C ${width * .58} ${-length * .72}, ${width * .5} ${-length * .17}, 0 0 Z`;
}

export default function LotusLine({ className = "", watermark = false, animateDraw = true, depth, mouseDepth }: { className?: string; watermark?: boolean; animateDraw?: boolean; depth?: string; mouseDepth?: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState(false);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let inView = false;
    const update = () => setActive(inView && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }, { threshold: 0.01 });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    update();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  const draw = animateDraw && !reduced;
  const shown = !draw || active;
  const opacity = watermark ? (active ? .075 : .06) : .3;
  const petalPaths = rows.flatMap(({ count, length, width, spread }, row) => Array.from({ length: count }, (_, index) => {
    const angle = count === 1 ? 0 : -spread + (spread * 2 * index) / (count - 1);
    return { key: `${row}-${index}`, d: petalPath(length, width), angle, row, length };
  }));

  return <motion.svg data-hero-depth={depth} data-hero-mouse={mouseDepth} ref={ref} aria-hidden="true" focusable="false" viewBox="0 0 600 470" fill="none" className={`pointer-events-none ${className}`} style={{ opacity }}>
    <defs>
      <linearGradient id={`${uid}-gold`} x1="70" y1="110" x2="530" y2="370" gradientUnits="userSpaceOnUse"><stop stopColor="#8C6A2B"/><stop offset=".48" stopColor="#F1DFA6"/><stop offset="1" stopColor="#C9A24B"/></linearGradient>
      <radialGradient id={`${uid}-blush`}><stop stopColor="#F4D3D6" stopOpacity=".12"/><stop offset="1" stopColor="#F4D3D6" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${uid}-sweep`}><stop stopColor="#F1DFA6" stopOpacity="0"/><stop offset=".5" stopColor="#FFF7DB" stopOpacity=".8"/><stop offset="1" stopColor="#F1DFA6" stopOpacity="0"/></linearGradient>
    </defs>
    <ellipse cx="300" cy="291" rx="248" ry="148" fill={`url(#${uid}-blush)`}/>
    <motion.g animate={draw ? (active ? { scale: [1, 1.008, 1] } : false) : undefined} transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "300px 322px" }}>
      {petalPaths.map(({ key, d, angle, row }, index) => <motion.path key={key} d={d} transform={`translate(300 326) rotate(${angle})`} fill="#F4D3D6" fillOpacity={row === 0 ? .07 : .045} stroke={`url(#${uid}-gold)`} strokeWidth="1.35" strokeLinejoin="round" initial={draw ? ({ pathLength: 0, opacity: .35 } as any) : false} animate={shown ? ({ pathLength: 1, opacity: 1 } as any) : false} transition={draw ? { duration: .52, delay: index * .12, ease } : undefined} />)}
      {petalPaths.filter(({ row }) => row < 2).map(({ key, length }, index) => <motion.path key={`vein-${key}`} d={`M300 326 C ${300 - length * .12} ${326 - length * .24}, ${300 - length * .12} ${326 - length * .61}, 300 ${326 - length * .86}`} transform={`rotate(${petalPaths[index]?.angle || 0} 300 326)`} stroke="#C9A24B" strokeWidth=".7" strokeOpacity=".48" strokeLinecap="round" initial={draw ? ({ pathLength: 0 } as any) : false} animate={shown ? ({ pathLength: 1 } as any) : false} transition={draw ? { duration: .42, delay: 1.2 + index * .04, ease } : undefined} />)}
      <path d="M270 321c2-16 13-24 30-24s28 8 30 24m-50-4c4-9 11-14 20-14s16 5 20 14m-29 5c1-8 4-13 9-17 5 4 8 9 9 17" stroke={`url(#${uid}-gold)`} strokeWidth="1.2" strokeLinecap="round"/>
      {[0, 1, 2, 3, 4].map((seed) => <circle key={seed} cx={286 + seed * 7} cy={307 - (seed % 2) * 4} r="1.6" fill="#C9A24B"/>)}
      {["M115 367 C208 337 392 337 485 367", "M72 394 C190 352 410 352 528 394", "M36 422 C166 373 434 373 564 422"].map((d, index) => <motion.path key={d} d={d} stroke={`url(#${uid}-gold)`} strokeWidth="1.2" strokeLinecap="round" initial={draw ? ({ pathLength: 0 } as any) : false} animate={shown ? ({ pathLength: 1 } as any) : false} transition={draw ? { duration: .65, delay: 2.15 + index * .12, ease } : undefined}/>)}
      {draw && active && <motion.path d="M40 390 C160 335 440 335 560 390" stroke={`url(#${uid}-sweep)`} strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 } as any} animate={{ pathLength: [0, 1, 0] } as any} transition={{ duration: 9, repeat: Infinity, repeatDelay: 4, ease: "linear", delay: 3.1}} />}
    </motion.g>
  </motion.svg>;
}
