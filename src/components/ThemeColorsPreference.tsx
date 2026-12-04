"use client";

import { THEME_EVENT, type SeasonIntensity } from "@/lib/theme-settings";
import { THEME_LABELS } from "@/lib/theme-deco";
import { useSeasonTheme } from "@/lib/use-season-theme";
import { useState } from "react";

// Profil : réglages perso du thème saisonnier (n'apparaît que quand un thème
// est allumé pour l'agent). Par défaut : complet, couleurs classiques, animé.
export default function ThemeColorsPreference() {
  const { active, theme, site, intensity, frozen } = useSeasonTheme();
  const [saving, setSaving] = useState(false);
  if (!active) return null;

  async function save(body: Record<string, unknown>) {
    setSaving(true);
    await fetch("/api/my-theme-colors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => {});
    setSaving(false);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const pill = (on: boolean) =>
    `px-3 py-1.5 transition-colors ${
      on ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]" : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
    }`;
  const group = `flex flex-wrap w-fit rounded-lg border border-white/10 overflow-hidden text-xs ${saving ? "opacity-60" : ""}`;
  const INT: { v: SeasonIntensity; label: string }[] = [
    { v: "complet", label: "Complet" },
    { v: "leger", label: "Léger" },
    { v: "masque", label: "Masqué" },
  ];

  return (
    <div className="card-hover glass-strong rounded-xl p-6 border border-transparent flex flex-col gap-4">
      <div>
        <p className="text-sm font-medium">Décorations — thème {THEME_LABELS[theme]}</p>
        <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
          Rien que pour toi. « Léger » garde la guirlande, les coins et le haut des cartes, sans la scène du bas ni ce qui
          tombe. « Figer » arrête toutes les animations.
        </p>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-4 text-xs">
        <div className="flex flex-col gap-1.5">
          <span className="text-[rgb(var(--muted))]">Affichage</span>
          <div className={group}>
            {INT.map((o) => (
              <button key={o.v} onClick={() => save({ intensity: o.v })} className={pill(intensity === o.v)}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
        {intensity !== "masque" && (
          <>
            <div className="flex flex-col gap-1.5">
              <span className="text-[rgb(var(--muted))]">Couleurs</span>
              <div className={group}>
                <button onClick={() => save({ value: "classique" })} className={pill(!site)}>
                  Classiques
                </button>
                <button onClick={() => save({ value: "site" })} className={pill(site)}>
                  Couleurs du site
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[rgb(var(--muted))]">Animations</span>
              <div className={group}>
                <button onClick={() => save({ frozen: false })} className={pill(!frozen)}>
                  Animées
                </button>
                <button onClick={() => save({ frozen: true })} className={pill(frozen)}>
                  Figées
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
