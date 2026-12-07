"use client";

import { useEffect } from "react";

// Design Glass : lumière qui suit la souris, comme dans l'aperçu.
//  - un halo doux sur le fond de la page, sous la souris ;
//  - sur la carte survolée : une lueur + un liseré lumineux sur le bord.
// Les décors des thèmes utilisent déjà ::before/::after des cartes : la
// lueur est donc un calque unique posé par-dessus la carte survolée (aucun
// élément ajouté dans les cartes elles-mêmes). Un seul écouteur pour tout le
// site ; ne fait rien tant que le design Glass n'est pas actif.
export default function GlassEffects() {
  useEffect(() => {
    const spot = document.createElement("div");
    spot.className = "dg-spot";
    const light = document.createElement("div");
    light.className = "dg-light";
    document.body.append(spot, light);

    let raf = 0;
    let target: HTMLElement | null = null;
    let x = -9999;
    let y = -9999;

    function apply() {
      raf = 0;
      spot.style.transform = `translate(${x}px, ${y}px)`;
      if (!target || !target.isConnected) {
        light.classList.remove("on");
        return;
      }
      const r = target.getBoundingClientRect();
      light.style.left = `${r.left}px`;
      light.style.top = `${r.top}px`;
      light.style.width = `${r.width}px`;
      light.style.height = `${r.height}px`;
      const radius = getComputedStyle(target).borderRadius;
      // Arrondi en px de la carte, ajusté au zoom (taille d'affichage).
      const scale = target.offsetWidth ? r.width / target.offsetWidth : 1;
      light.style.borderRadius = radius.endsWith("px") ? `${parseFloat(radius) * scale}px` : radius;
      light.style.setProperty("--lx", `${x - r.left}px`);
      light.style.setProperty("--ly", `${y - r.top}px`);
      light.classList.add("on");
      // Ancien reflet dans le fond de la carte (en %, juste même avec le zoom).
      target.style.setProperty("--mx", `${((x - r.left) / r.width) * 100}%`);
      target.style.setProperty("--my", `${((y - r.top) / r.height) * 100}%`);
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(apply);
    }
    function onMove(e: PointerEvent) {
      if (!document.documentElement.classList.contains("dglass")) return;
      x = e.clientX;
      y = e.clientY;
      target = (e.target as Element | null)?.closest?.(".card-hover") as HTMLElement | null;
      schedule();
    }
    function onLeave() {
      target = null;
      x = y = -9999;
      schedule();
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", schedule, { capture: true });
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      spot.remove();
      light.remove();
    };
  }, []);
  return null;
}
