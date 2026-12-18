"use client";
import { useEffect, useState } from "react";

export function useMotionOK() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const width = window.matchMedia("(min-width: 1024px)");
    const pointer = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowed(width.matches && pointer.matches && !reduced.matches && query.get("motion") !== "off");
    update();
    width.addEventListener("change", update); pointer.addEventListener("change", update); reduced.addEventListener("change", update);
    return () => { width.removeEventListener("change", update); pointer.removeEventListener("change", update); reduced.removeEventListener("change", update); };
  }, []);
  return allowed;
}
