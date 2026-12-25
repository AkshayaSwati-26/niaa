"use client";

import { useEffect, useState } from "react";
import styles from "./HomeReloadPreloader.module.css";

let playedOnThisDocument = false;

export default function HomeReloadPreloader() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (playedOnThisDocument || window.location.pathname !== "/" ||
      entry?.type !== "reload" || new URL(entry.name).pathname !== "/" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setShow(true);
    const finish = () => {
      playedOnThisDocument = true;
      setShow(false);
    };
    const timer = window.setTimeout(finish, 1500);
    window.addEventListener("keydown", finish, { once: true });
    window.addEventListener("pointerdown", finish, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("pointerdown", finish);
    };
  }, []);

  if (!show) return null;
  return <div aria-hidden="true" className={styles.overlay}>
    <div className={styles.mark}>
      <svg viewBox="0 0 120 82" className={styles.lotus} fill="none">
        <path pathLength="1" d="M60 66C38 48 44 22 60 4c16 18 22 44 0 62Z" />
        <path pathLength="1" d="M60 66C33 62 22 39 22 18c22 6 37 24 38 48Zm0 0c27-4 38-27 38-48-22 6-37 24-38 48Z" />
        <path pathLength="1" d="M60 66C35 76 13 61 4 39c22-1 43 9 56 27Zm0 0c25 10 47-5 56-27-22-1-43 9-56 27Z" />
        <path pathLength="1" d="M34 75q26-9 52 0" />
      </svg>
      <span className={styles.name}>Niaa</span>
      <span className={styles.caption}>Handcrafted in Chennai</span>
    </div>
  </div>;
}
