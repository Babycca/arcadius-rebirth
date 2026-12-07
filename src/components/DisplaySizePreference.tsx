"use client";

import { useEffect, useState } from "react";
import { parseSize, SIZE_ZOOM, type DisplaySize } from "@/lib/display-size";

const SIZES: { v: DisplaySize; label: string }[] = [
  { v: "petite", label: "Petite" },
  { v: "normale", label: "Normale" },
  { v: "moyenne", label: "Moyenne" },
  { v: "grande", label: "Grande" },
];

// Mon profil › Modifier : taille d'affichage du site (design Glass seulement).
// Enregistrée sur le compte et appliquée tout de suite.
export default function DisplaySizePreference() {
  const [size, setSize] = useState<DisplaySize>("normale");

  useEffect(() => {
    fetch("/api/my-display-size")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSize(parseSize(d?.value)))
      .catch(() => {});
  }, []);

  async function choose(v: DisplaySize) {
    setSize(v);
    document.documentElement.style.setProperty("--dg-zoom", String(SIZE_ZOOM[v]));
    await fetch("/api/my-display-size", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: v }),
    }).catch(() => {});
  }

  return (
    <div className="dg-only px-1.5 pt-1">
      <p className="text-xs text-[rgb(var(--muted))] mb-2">Taille d&apos;affichage du site</p>
      <div className="flex w-fit rounded-lg border border-white/10 overflow-hidden text-xs">
        {SIZES.map((s) => (
          <button
            key={s.v}
            onClick={() => choose(s.v)}
            className={`px-2.5 py-1.5 transition-colors ${
              size === s.v
                ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]"
                : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
