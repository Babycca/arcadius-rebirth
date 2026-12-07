"use client";

import { useEffect, useState } from "react";
import { Rocket } from "lucide-react";
import { parseOpti, applyOpti, levelFromRoot, type OptiLevel } from "@/lib/optimisation";

// Design Glass : Optimisation en bas du menu. Menu fermé : la fusée (dorée
// quand une optimisation est active). Menu ouvert : les 4 niveaux au choix.
// Même réglage que la carte Optimisation du profil, enregistré sur le compte.
const LEVELS: { v: OptiLevel; label: string }[] = [
  { v: "aucune", label: "Aucune" },
  { v: "faible", label: "Faible" },
  { v: "moyen", label: "Moyen" },
  { v: "total", label: "Totale" },
];

export default function OptiRailToggle() {
  const [level, setLevel] = useState<OptiLevel>("aucune");

  useEffect(() => {
    const root = document.documentElement;
    setLevel(levelFromRoot(root));
    // Suit aussi les changements faits depuis la carte du profil.
    const obs = new MutationObserver(() => setLevel(levelFromRoot(root)));
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  async function choose(v: OptiLevel) {
    if (v === level) return;
    applyOpti(document.documentElement, v);
    setLevel(v);
    await fetch("/api/my-optimisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: parseOpti(v) }),
    }).catch(() => {});
  }

  const on = level !== "aucune";
  return (
    <div className={`dg-only dg-boost${on ? " on" : ""}`}>
      <div className="dg-boost-head">
        <Rocket size={20} key={level} />
        <span>Optimisation</span>
      </div>
      <div className="dg-boost-seg" role="radiogroup" aria-label="Optimisation">
        {LEVELS.map((l) => (
          <button
            key={l.v}
            type="button"
            role="radio"
            aria-checked={level === l.v}
            onClick={() => choose(l.v)}
            className={level === l.v ? "sel" : ""}
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  );
}
