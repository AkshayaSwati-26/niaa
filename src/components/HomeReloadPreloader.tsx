"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./HomeReloadPreloader.module.css";

let playedOnThisDocument = false;

export default function HomeReloadPreloader() {
  const [phase, setPhase] = useState<"hidden" | "visible" | "leaving">("hidden");

  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (playedOnThisDocument || window.location.pathname !== "/" || navigation?.type !== "reload" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = window.setTimeout(() => {
      playedOnThisDocument = true;
      setPhase("visible");
    }, 0);
    const leave = window.setTimeout(() => setPhase("leaving"), 1150);
    const finish = window.setTimeout(() => setPhase("hidden"), 1550);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(leave);
      window.clearTimeout(finish);
    };
  }, []);

  if (phase === "hidden") return null;
  return createPortal(<div className={`${styles.overlay} ${phase === "leaving" ? styles.leaving : ""}`}>
    <div className={styles.mark}>
      <div className={styles.halo} aria-hidden="true" />
      <img className={styles.logo} src="/brand/niaa-rose-gold.webp" width="1033" height="648" alt="Niaa" />
      <span className={styles.caption}>Handcrafted in Chennai</span>
    </div>
    <button type="button" className={styles.skip} onClick={() => setPhase("hidden")}>Skip intro</button>
  </div>, document.body);
}
