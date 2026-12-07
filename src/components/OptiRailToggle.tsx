"use client";

import { useEffect, useState } from "react";
import { Rocket } from "lucide-react";
import { parseOpti, type OptiLevel } from "@/lib/optimisation";

// Design Glass : interrupteur « Optimisation » en bas du menu (comme l'aperçu).
// Activé = le niveau choisi dans Mon profil (Totale par défaut), désactivé =
// Aucune. Même réglage que la carte Optimisation du profil, enregistré sur le compte.
const LAST_KEY = "arcadius-opti-last";

function currentLevel(): OptiLevel {
  const c = document.documentElement.classList;
  return c.contains("opti-total") ? "total" : c.contains("opti-faible") ? "faible" : "aucune";
}

export default function OptiRailToggle() {
  const [level, setLevel] = useState<OptiLevel>("aucune");

  useEffect(() => {
    setLevel(currentLevel());
    // Suit aussi les changements faits depuis la carte du profil.
    const obs = new MutationObserver(() => setLevel(currentLevel()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  async function toggle() {
    let next: OptiLevel = "aucune";
    if (level === "aucune") {
      let last: string | null = null;
      try {
        last = localStorage.getItem(LAST_KEY);
      } catch {
        // ignore
      }
      next = last === "faible" ? "faible" : "total";
    } else {
      try {
        localStorage.setItem(LAST_KEY, level);
      } catch {
        // ignore
      }
    }
    const root = document.documentElement;
    root.classList.toggle("opti-faible", next === "faible");
    root.classList.toggle("opti-total", next === "total");
    setLevel(next);
    await fetch("/api/my-optimisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: parseOpti(next) }),
    }).catch(() => {});
  }

  const on = level !== "aucune";
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className={`dg-only dg-boost${on ? " on" : ""}`}>
      <Rocket size={20} />
      <span>Optimisation</span>
      <i className="dg-bsw" />
    </button>
  );
}
