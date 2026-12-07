"use client";

import { useEffect, useState } from "react";
import {
  DESIGN_KEY,
  DESIGN_MODE_KEY,
  parseDesign,
  parseDesignMode,
  glassActive,
  type SiteDesign,
  type DesignMode,
} from "@/lib/design-settings";

const DESIGNS: { v: SiteDesign; label: string }[] = [
  { v: "og", label: "OG" },
  { v: "glass", label: "Glass" },
];
const MODES: { v: DesignMode; label: string }[] = [
  { v: "off", label: "Désactivé" },
  { v: "admins", label: "Aperçu admins" },
  { v: "on", label: "Pour tout le monde" },
];

// Administration › Design du site (admins seulement). Le changement s'applique
// tout de suite pour l'admin qui clique ; les autres le voient en rechargeant
// (ou via le bouton « Actualiser tout le monde »).
export default function DesignToggle() {
  const [design, setDesign] = useState<SiteDesign>("og");
  const [mode, setMode] = useState<DesignMode>("off");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/app-settings/${DESIGN_KEY}`).then((r) => r.json()),
      fetch(`/api/app-settings/${DESIGN_MODE_KEY}`).then((r) => r.json()),
    ])
      .then(([d, m]) => {
        setDesign(parseDesign(d.value));
        setMode(parseDesignMode(m.value));
      })
      .finally(() => setLoaded(true));
  }, []);

  async function save(key: string, value: string, nextDesign: SiteDesign, nextMode: DesignMode) {
    // Aperçu immédiat pour l'admin qui clique.
    document.documentElement.classList.toggle("dglass", glassActive(nextDesign, nextMode, true));
    await fetch(`/api/app-settings/${key}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
  }

  if (!loaded) return null;

  const pill = (on: boolean) =>
    `px-3 py-1.5 transition-colors ${
      on ? "bg-white/10 text-[rgb(var(--foreground))]" : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
    }`;

  return (
    <div className="card-hover glass-strong rounded-xl p-5 border border-transparent flex flex-col gap-4 mt-6">
      <div>
        <p className="text-sm font-medium">Design du site</p>
        <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
          « OG » : le design d&apos;origine. « Glass » : le nouveau design en verre. « Aperçu admins » : seuls les comptes
          admin voient Glass, les agents gardent OG. On peut revenir à OG à tout moment.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-[rgb(var(--muted))] w-20">Design</span>
        <div className="flex flex-wrap rounded-lg border border-white/10 overflow-hidden">
          {DESIGNS.map((d) => (
            <button
              key={d.v}
              onClick={() => {
                setDesign(d.v);
                save(DESIGN_KEY, d.v, d.v, mode);
              }}
              className={pill(design === d.v)}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-[rgb(var(--muted))] w-20">Visible</span>
        <div className="flex flex-wrap rounded-lg border border-white/10 overflow-hidden">
          {MODES.map((m) => (
            <button
              key={m.v}
              onClick={() => {
                setMode(m.v);
                save(DESIGN_MODE_KEY, m.v, design, m.v);
              }}
              className={pill(mode === m.v)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
