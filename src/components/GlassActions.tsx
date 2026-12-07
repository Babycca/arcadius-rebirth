"use client";

import { useEffect } from "react";
import { confettiFrom } from "@/lib/glass-fx";

// Design Glass : petites animations quand on fait une action, sans toucher
// aux pages elles-mêmes. Tout passe par un seul composant qui observe ce qui
// apparaît / disparaît à l'écran :
//  - copier un message : bulle « Copié ✓ » ;
//  - épingler une page : la punaise fait « pop », la page arrive en douceur ;
//  - supprimer une ligne : elle s'efface et se replie au lieu de sauter ;
//  - champ enregistré : il clignote en vert ;
//  - archiver la comptabilité : confettis ;
//  - fenêtres : se ferment en fondu (l'ouverture est en CSS) ;
//  - menus déroulants / sections pliables : s'ouvrent et se ferment en glissant.
// Rien en design OG, ni en Optimisation Moyen / Totale.

const OVERLAY = ".fixed.inset-0.flex.items-center.justify-center";
const EASE = "cubic-bezier(.22, 1, .36, 1)";

function on(): boolean {
  const c = document.documentElement.classList;
  return c.contains("dglass") && !c.contains("opti-faible") && !c.contains("opti-total");
}

function isOurs(el: Element) {
  return el.hasAttribute("data-dg-ghost") || /\b(dg-|tdeco)/.test(String(el.className));
}

/** Remet un clone de l'élément retiré à sa place le temps d'une animation de sortie. */
function ghostAt(removed: Element, parent: Node, next: Node | null): HTMLElement | null {
  if (!(parent as Element).isConnected) return null;
  const ghost = removed.cloneNode(true) as HTMLElement;
  ghost.setAttribute("data-dg-ghost", "");
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.pointerEvents = "none";
  try {
    if (next && next.parentNode === parent) parent.insertBefore(ghost, next);
    else parent.appendChild(ghost);
  } catch {
    return null;
  }
  return ghost;
}

function collapseOut(ghost: HTMLElement) {
  if (ghost.tagName === "TR") {
    const fade = ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-12px)" }], {
      duration: 220,
      easing: "ease-in",
      fill: "forwards",
    });
    fade.onfinish = () => {
      const cells = Array.from(ghost.children) as HTMLElement[];
      cells.forEach((td) => {
        td.innerHTML = "";
        td.animate([{ paddingTop: getComputedStyle(td).paddingTop, paddingBottom: getComputedStyle(td).paddingBottom }, { paddingTop: "0px", paddingBottom: "0px" }], {
          duration: 200,
          easing: EASE,
          fill: "forwards",
        });
      });
      setTimeout(() => ghost.remove(), 210);
    };
    return;
  }
  const h = ghost.getBoundingClientRect().height;
  const cs = getComputedStyle(ghost);
  ghost.style.overflow = "hidden";
  ghost
    .animate(
      [
        { opacity: 1, transform: "none", height: `${h}px`, marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom },
        { opacity: 0, transform: "translateX(-14px)", height: `${h}px`, offset: 0.45 },
        { opacity: 0, transform: "translateX(-14px)", height: "0px", marginTop: "0px", marginBottom: "0px", paddingTop: "0px", paddingBottom: "0px" },
      ],
      { duration: 380, easing: EASE, fill: "forwards" },
    )
    .onfinish = () => ghost.remove();
}

function expandIn(el: HTMLElement) {
  if (el.tagName === "TR") {
    el.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: EASE });
    return;
  }
  const h = el.getBoundingClientRect().height;
  if (!h) return;
  const prev = el.style.overflow;
  el.style.overflow = "hidden";
  el.animate([{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 320, easing: EASE }).onfinish = () => {
    el.style.overflow = prev;
  };
}

function collapseGhost(removed: Element, parent: Node, next: Node | null) {
  const ghost = ghostAt(removed, parent, next);
  if (!ghost) return;
  const h = ghost.getBoundingClientRect().height;
  ghost.style.overflow = "hidden";
  ghost.animate([{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 260, easing: EASE, fill: "forwards" }).onfinish =
    () => ghost.remove();
}

function bubble(target: Element, text: string) {
  const r = target.getBoundingClientRect();
  const b = document.createElement("div");
  b.className = "dg-bubble";
  b.textContent = text;
  b.style.left = `${r.left + r.width / 2}px`;
  b.style.top = `${r.top - 6}px`;
  document.body.appendChild(b);
  b.animate(
    [
      { opacity: 0, transform: "translate(-50%, -60%) scale(.8)" },
      { opacity: 1, transform: "translate(-50%, -100%) scale(1)", offset: 0.25 },
      { opacity: 1, transform: "translate(-50%, -100%) scale(1)", offset: 0.75 },
      { opacity: 0, transform: "translate(-50%, -130%) scale(.95)" },
    ],
    { duration: 1100, easing: EASE },
  ).onfinish = () => b.remove();
}

export default function GlassActions() {
  useEffect(() => {
    let lastRow: { el: Element; t: number } | null = null;
    let toggle: { scope: Element; t: number } | null = null;
    let pinAt = 0;
    let lastField: { el: HTMLElement; t: number } | null = null;
    let archive: { btn: Element; t: number } | null = null;

    function onPointerDown(e: PointerEvent) {
      if (!on()) return;
      const t = e.target as Element | null;
      if (!t || t.closest(OVERLAY)) return;
      const row = t.closest("main tr, main li, main [class*='justify-between'], aside [class*='group']");
      if (row && row.parentElement && row.parentElement.children.length > 1) lastRow = { el: row, t: Date.now() };
    }

    function onClick(e: MouseEvent) {
      if (!on()) return;
      const btn = (e.target as Element | null)?.closest?.("button");
      if (!btn) return;
      // Copier : bulle « Copié ✓ » + petit rebond du bouton.
      if (btn.querySelector("svg.lucide-copy")) {
        bubble(btn, "Copié ✓");
        btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 350, easing: EASE });
      }
      // Épingler : la punaise fait « pop ».
      const pin = btn.querySelector("svg.lucide-pin, svg.lucide-pin-off");
      if (pin) {
        pinAt = Date.now();
        pin.animate(
          [{ transform: "scale(1) rotate(0)" }, { transform: "scale(1.6) rotate(-25deg)" }, { transform: "scale(1) rotate(0)" }],
          { duration: 450, easing: EASE },
        );
      }
      // Sections pliables / menus : ce qui apparaît juste après va glisser.
      if (btn.querySelector("svg.lucide-chevron-down, svg.lucide-chevron-up, svg.lucide-chevron-right")) {
        toggle = { scope: btn.closest(".glass-strong") ?? btn.parentElement?.parentElement ?? btn, t: Date.now() };
      }
      // Archiver la comptabilité : confettis une fois l'archivage réussi.
      if (/Archiver la comptabilit/.test(btn.textContent ?? "")) archive = { btn, t: Date.now() };
    }

    function onChange(e: Event) {
      const el = e.target as HTMLElement | null;
      if (el && el.matches("main input, main select, main textarea")) lastField = { el, t: Date.now() };
    }

    // Champ enregistré / archivage : on regarde les enregistrements réussis.
    const w = window as typeof window & { __dgFetch?: boolean };
    const origFetch = window.fetch;
    if (!w.__dgFetch) {
      w.__dgFetch = true;
      window.fetch = async (...args: Parameters<typeof fetch>) => {
        const res = await origFetch(...args);
        try {
          const method = (args[1]?.method ?? (args[0] instanceof Request ? args[0].method : "GET")).toUpperCase();
          if (res.ok && method !== "GET") window.dispatchEvent(new CustomEvent("dg:saved", { detail: { method } }));
        } catch {
          // ignore
        }
        return res;
      };
    }
    function onSaved() {
      if (!on()) return;
      const now = Date.now();
      if (lastField && now - lastField.t < 4000 && lastField.el.isConnected) {
        const el = lastField.el;
        el.classList.remove("dg-saved");
        void el.offsetWidth;
        el.classList.add("dg-saved");
        setTimeout(() => el.classList.remove("dg-saved"), 1400);
        lastField = null;
      }
      if (archive && now - archive.t < 20000) {
        const btn = archive.btn.isConnected ? archive.btn : document.querySelector("main .dg-row2 button:last-child");
        confettiFrom(btn);
        document.querySelector("main table")?.closest(".glass-strong")?.animate(
          [{ transform: "none", opacity: 1 }, { transform: "translateY(10px) scale(.98)", opacity: 0.4 }, { transform: "none", opacity: 1 }],
          { duration: 700, easing: EASE },
        );
        archive = null;
      }
    }
    window.addEventListener("dg:saved", onSaved);

    const obs = new MutationObserver((list) => {
      if (!on()) return;
      const now = Date.now();
      for (const m of list) {
        // Éléments retirés.
        m.removedNodes.forEach((n) => {
          if (!(n instanceof Element) || isOurs(n)) return;
          // Fenêtre qui se ferme : fondu.
          const ov = n.matches(OVERLAY) ? n : n.querySelector("main") ? null : n.querySelector(OVERLAY);
          if (ov) {
            const g = ov.cloneNode(true) as HTMLElement;
            g.setAttribute("data-dg-ghost", "");
            g.classList.add("dg-closing");
            g.style.pointerEvents = "none";
            document.body.appendChild(g);
            setTimeout(() => g.remove(), 260);
            return;
          }
          // Ligne supprimée : elle s'efface et se replie.
          if (lastRow && n === lastRow.el && now - lastRow.t < 20000) {
            lastRow = null;
            const g = ghostAt(n, m.target, m.nextSibling);
            if (g) collapseOut(g);
            return;
          }
          // Section pliable qui se ferme.
          if (toggle && now - toggle.t < 600 && toggle.scope.contains(m.target as Node) && n instanceof HTMLElement && n.tagName !== "SVG") {
            collapseGhost(n, m.target, m.nextSibling);
          }
        });
        // Éléments ajoutés.
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement) || isOurs(n) || n.matches(OVERLAY)) return;
          if (n.tagName === "svg" || n.tagName === "SVG") return;
          // Page épinglée qui arrive dans « Épinglés ».
          if (now - pinAt < 2000 && n.closest(".dg-pinned")) {
            n.classList.add("dg-new");
            setTimeout(() => n.classList.remove("dg-new"), 2500);
            expandIn(n);
            return;
          }
          // Section pliable qui s'ouvre.
          if (toggle && now - toggle.t < 600 && toggle.scope.contains(n)) {
            expandIn(n);
            return;
          }
          // Petit menu / liste de suggestions qui apparaît.
          if (n.closest("main, aside")) {
            const pos = getComputedStyle(n).position;
            if ((pos === "absolute" || pos === "fixed") && n.getBoundingClientRect().height > 20) {
              n.animate(
                [{ opacity: 0, transform: "translateY(-6px) scale(.98)" }, { opacity: 1, transform: "none" }],
                { duration: 180, easing: EASE },
              );
            }
          }
        });
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("change", onChange, true);
    return () => {
      obs.disconnect();
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("change", onChange, true);
      window.removeEventListener("dg:saved", onSaved);
    };
  }, []);
  return null;
}
