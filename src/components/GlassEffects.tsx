"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Montants qui « défilent » jusqu'à leur valeur à l'arrivée sur une page,
// comme dans l'aperçu. Chaque élément ne s'anime qu'une fois, et on
// s'arrête net si le site change la valeur entre-temps.
const COUNT_SEL = "main .dg-big, main .glass-strong p.text-lg, main .glass-strong p.text-2xl, main .glass-strong .text-2xl";
const counted = new WeakSet<Element>();
function animateNumbers() {
  const root = document.documentElement;
  if (!root.classList.contains("dglass") || root.classList.contains("opti-total")) return;
  document.querySelectorAll(COUNT_SEL).forEach((el) => {
    if (counted.has(el) || el.children.length > 0) return;
    const final = el.textContent ?? "";
    const m = final.match(/^([^\d]*?)(\d[\d\s\u00a0\u202f]*)$/);
    if (!m) return;
    const digits = m[2].replace(/\D/g, "");
    const value = Number(digits);
    if (!value || digits.length > 12) return;
    counted.add(el);
    const prefix = m[1];
    const sep = (m[2].match(/[\s\u00a0\u202f]/) ?? ["\u202f"])[0];
    const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    const t0 = performance.now();
    let last = "";
    const step = (t: number) => {
      if (last && el.textContent !== last) return; // valeur changée par le site : on laisse.
      const k = Math.min(1, (t - t0) / 1100);
      const e = 1 - Math.pow(1 - k, 4);
      last = k < 1 ? prefix + fmt(Math.round(value * e)) : final;
      el.textContent = last;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// Design Glass : lumière qui suit la souris, comme dans l'aperçu.
//  - un halo doux sur le fond de la page, sous la souris ;
//  - sur la carte survolée : une lueur + un liseré lumineux sur le bord.
// Les décors des thèmes utilisent déjà ::before/::after des cartes : la
// lueur est donc un calque unique posé par-dessus la carte survolée (aucun
// élément ajouté dans les cartes elles-mêmes). Un seul écouteur pour tout le
// site ; ne fait rien tant que le design Glass n'est pas actif.
export default function GlassEffects() {
  const pathname = usePathname();
  useEffect(() => {
    // Les données arrivent parfois un peu après la page : quelques passages.
    const timers = [60, 450, 1200, 2500].map((d) => setTimeout(animateNumbers, d));
    return () => timers.forEach(clearTimeout);
  }, [pathname]);

  useEffect(() => {
    const light = document.createElement("div");
    light.className = "dg-light";
    // Transition entre les pages : voile de couleur qui s'ouvre depuis le clic.
    const veil = document.createElement("div");
    veil.className = "dg-veil";
    // Teinte selon l'heure (matin doré, soir orangé, nuit bleutée), très légère.
    const tint = document.createElement("div");
    tint.className = "dg-daytint";
    document.body.append(light, veil, tint);

    function dayTint() {
      const h = new Date().getHours();
      tint.style.background =
        h >= 6 && h < 11 ? "rgb(255 190 120 / .10)" : h >= 11 && h < 17 ? "rgb(255 255 255 / .04)" : h >= 17 && h < 21 ? "rgb(255 140 110 / .10)" : "rgb(90 110 255 / .10)";
    }
    dayTint();
    const tintTimer = setInterval(dayTint, 300000);

    function onClick(e: MouseEvent) {
      const root = document.documentElement;
      if (!root.classList.contains("dglass") || root.classList.contains("opti-total") || root.classList.contains("opti-faible")) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const href = a.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("/api") || href === location.pathname) return;
      veil.style.setProperty("--vx", `${e.clientX}px`);
      veil.style.setProperty("--vy", `${e.clientY}px`);
      veil.classList.remove("go");
      void veil.offsetWidth;
      veil.classList.add("go");
    }
    document.addEventListener("click", onClick, true);

    let raf = 0;
    let target: HTMLElement | null = null;
    let x = -9999;
    let y = -9999;

    function apply() {
      raf = 0;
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
      // Petite inclinaison 3D sur les cartes de taille moyenne (pas les grands panneaux).
      if (r.height < 260 && r.width < 700 && !target.matches(".glass")) {
        const px = (x - r.left) / r.width - 0.5;
        const py = (y - r.top) / r.height - 0.5;
        target.style.setProperty("--rx", `${(-py * 5).toFixed(2)}deg`);
        target.style.setProperty("--ry", `${(px * 6).toFixed(2)}deg`);
      }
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
      const next = (e.target as Element | null)?.closest?.(".card-hover") as HTMLElement | null;
      if (target && target !== next) {
        target.style.removeProperty("--rx");
        target.style.removeProperty("--ry");
      }
      target = next;
      schedule();
    }
    function onLeave() {
      target = null;
      x = y = -9999;
      schedule();
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    // Flou en pause pendant le défilement (voir globals.css), réactivé à l'arrêt.
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    function onScroll() {
      const root = document.documentElement;
      if (!root.classList.contains("dglass")) return;
      if (!root.classList.contains("dg-scrolling")) root.classList.add("dg-scrolling");
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => root.classList.remove("dg-scrolling"), 220);
    }
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("scroll", onScroll, { capture: true });
      clearTimeout(scrollTimer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      light.remove();
      veil.remove();
      tint.remove();
      clearInterval(tintTimer);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
