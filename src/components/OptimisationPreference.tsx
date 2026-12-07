"use client";

import { useEffect, useState } from "react";
import { parseOpti, applyOpti, type OptiLevel } from "@/lib/optimisation";
import { parsePersoDesign, type SiteDesign } from "@/lib/design-settings";

const LEVELS: { v: OptiLevel; label: string; hint: string }[] = [
  { v: "aucune", label: "Aucune", hint: "Toutes les animations et tous les effets." },
  { v: "faible", label: "Faible", hint: "Plus de flou sur les cartes et les bulles (le menu garde le sien). Tout le reste est pareil." },
  { v: "moyen", label: "Moyen", hint: "Plus aucun flou, ni neige qui tombe, lumières ou étoiles filantes : plus fluide, presque pareil." },
  { v: "total", label: "Totale", hint: "Toutes les animations et effets coupés : le plus fluide possible, mais plus sobre." },
];

// Mon profil › Optimisation : pour les agents dont le site rame. Enregistré
// sur le compte (suit l'agent partout) et appliqué tout de suite.
export default function OptimisationPreference() {
  const [level, setLevel] = useState<OptiLevel>("aucune");
  const [loaded, setLoaded] = useState(false);
  // Choix du design pour ce compte seulement (visible si le Glass lui est proposé).
  const [avail, setAvail] = useState(false);
  const [design, setDesign] = useState<SiteDesign>("glass");

  useEffect(() => {
    const root = document.documentElement;
    setAvail(root.dataset.dgAvail === "1");
    setDesign(root.classList.contains("dglass") ? "glass" : "og");
    fetch("/api/my-design")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setDesign(parsePersoDesign(d.value)))
      .catch(() => {});
  }, []);

  async function chooseDesign(v: SiteDesign) {
    setDesign(v);
    document.documentElement.classList.toggle("dglass", v === "glass");
    await fetch("/api/my-design", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: v }),
    }).catch(() => {});
  }

  useEffect(() => {
    fetch("/api/my-optimisation")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLevel(parseOpti(d?.value)))
      .finally(() => setLoaded(true));
  }, []);

  async function choose(v: OptiLevel) {
    setLevel(v);
    const root = document.documentElement;
    applyOpti(root, v);
    await fetch("/api/my-optimisation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: v }),
    }).catch(() => {});
  }

  if (!loaded) return null;
  const current = LEVELS.find((l) => l.v === level)!;

  const optiBlock = (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-sm font-medium">Optimisation</p>
        <p className="text-xs text-[rgb(var(--muted))] mt-0.5">Si le site rame chez toi. Rien que pour toi.</p>
      </div>
      <div className="flex flex-wrap w-fit rounded-lg border border-white/10 overflow-hidden text-xs">
        {LEVELS.map((l) => (
          <button
            key={l.v}
            onClick={() => choose(l.v)}
            className={`px-3 py-1.5 transition-colors ${
              level === l.v
                ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]"
                : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-[rgb(var(--muted))]">{current.hint}</p>
    </div>
  );

  return (
    <div className="card-hover glass-strong rounded-xl p-6 border border-transparent flex flex-col md:flex-row md:items-start md:justify-between gap-6">
      {optiBlock}
      {avail && (
        <div className="flex flex-col gap-3 md:items-end md:text-right">
          <div>
            <p className="text-sm font-medium">Design du site</p>
            <p className="text-xs text-[rgb(var(--muted))] mt-0.5">Rien que pour toi : garde l&apos;ancien design si tu préfères.</p>
          </div>
          <div className="flex w-fit rounded-lg border border-white/10 overflow-hidden text-xs">
            {(["glass", "og"] as const).map((v) => (
              <button
                key={v}
                onClick={() => chooseDesign(v)}
                className={`px-3 py-1.5 transition-colors ${
                  design === v
                    ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]"
                    : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                }`}
              >
                {v === "glass" ? "Glass" : "OG Design"}
              </button>
            ))}
          </div>
          <p className="text-xs text-[rgb(var(--muted))]">
            {design === "glass" ? "Le nouveau design en verre." : "L'ancien design, comme avant."}
          </p>
        </div>
      )}
    </div>
  );
}
