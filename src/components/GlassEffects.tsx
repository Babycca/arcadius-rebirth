"use client";

import { useEffect } from "react";

// Design Glass : la lumière des cartes suit la souris. Un seul écouteur pour
// toute la page, ne fait rien tant que le design Glass n'est pas actif.
export default function GlassEffects() {
  useEffect(() => {
    let raf = 0;
    let target: HTMLElement | null = null;
    let x = 0;
    let y = 0;
    function apply() {
      raf = 0;
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${x - r.left}px`);
      target.style.setProperty("--my", `${y - r.top}px`);
    }
    function onMove(e: PointerEvent) {
      if (!document.documentElement.classList.contains("dglass")) return;
      const el = (e.target as Element | null)?.closest?.(".card-hover, .glass-strong") as HTMLElement | null;
      target = el;
      x = e.clientX;
      y = e.clientY;
      if (el && !raf) raf = requestAnimationFrame(apply);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
