"use client";

import { useEffect, useState } from "react";
import { THEME_KEY, THEME_MODE_KEY, THEME_EVENT, parseMode, parseTheme, type SeasonMode, type SeasonTheme } from "@/lib/theme-settings";

// Dans l'ordre de l'année, l'anniversaire (sans date fixe) à la fin.
const THEMES: { v: SeasonTheme; label: string }[] = [
  { v: "nouvelan", label: "Nouvel An" },
  { v: "valentin", label: "Saint-Valentin" },
  { v: "paques", label: "Pâques" },
  { v: "ete", label: "Été" },
  { v: "juillet", label: "14 juillet" },
  { v: "halloween", label: "Halloween" },
  { v: "noel", label: "Noël" },
  { v: "anniv", label: "Anniversaire" },
];
const MODES: { v: SeasonMode; label: string }[] = [
  { v: "off", label: "Désactivé" },
  { v: "admins", label: "Aperçu admins" },
  { v: "on", label: "Pour tout le monde" },
];

// Administration › Thèmes : choix du thème saisonnier et de qui le voit.
// Les couleurs des décorations se choisissent par chaque agent dans son profil.
export default function SeasonalThemeToggle() {
  const [theme, setTheme] = useState<SeasonTheme>("noel");
  const [mode, setMode] = useState<SeasonMode>("off");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/app-settings/${THEME_KEY}`).then((r) => r.json()),
      fetch(`/api/app-settings/${THEME_MODE_KEY}`).then((r) => r.json()),
    ])
      .then(([t, m]) => {
        setTheme(parseTheme(t.value));
        setMode(parseMode(m.value));
      })
      .finally(() => setLoaded(true));
  }, []);

  async function save(key: string, value: string) {
    await fetch(`/api/app-settings/${key}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  if (!loaded) return null;

  const pill = (on: boolean) =>
    `px-3 py-1.5 transition-colors ${
      on ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]" : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
    }`;

  return (
    <div className="card-hover glass-strong rounded-xl p-5 border border-transparent flex flex-col gap-4 mt-6">
      <div>
        <p className="text-sm font-medium">Thèmes</p>
        <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
          Décore tout le site selon la saison ou l'événement. « Aperçu admins » : visible seulement par les comptes admin.
          Chaque agent peut régler ses couleurs, l'intensité et figer les animations dans son profil.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-[rgb(var(--muted))] w-16">Thème</span>
        <div className="flex flex-wrap rounded-lg border border-white/10 overflow-hidden">
          {THEMES.map((o) => (
            <button
              key={o.v}
              onClick={() => {
                setTheme(o.v);
                save(THEME_KEY, o.v);
              }}
              className={pill(theme === o.v)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="text-[rgb(var(--muted))] w-16">Visible</span>
        <div className="flex rounded-lg border border-white/10 overflow-hidden">
          {MODES.map((o) => (
            <button
              key={o.v}
              onClick={() => {
                setMode(o.v);
                save(THEME_MODE_KEY, o.v);
              }}
              className={pill(mode === o.v)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <BirthdayList />
    </div>
  );
}

type AgentLite = { id: string; firstName: string; lastName: string; active?: boolean };

// Anniversaires : un admin met la date d'un agent, et ce jour-là (de minuit à
// minuit) l'agent voit le thème Anniversaire avec son prénom, rien que pour lui.
function BirthdayList() {
  const [agents, setAgents] = useState<AgentLite[]>([]);
  const [dates, setDates] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const year = new Date().getFullYear();
  const d = new Date();
  const today = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    Promise.all([fetch("/api/agents").then((r) => (r.ok ? r.json() : [])), fetch("/api/theme-birthdays").then((r) => (r.ok ? r.json() : {}))])
      .then(([a, b]) => {
        setAgents(Array.isArray(a) ? a.filter((x: AgentLite) => x.active !== false) : []);
        setDates((b && typeof b === "object" ? b : {}) as Record<string, string>);
      })
      .catch(() => setErr("Impossible de charger les agents."));
  }, []);

  async function save(agentId: string, date: string) {
    setErr(null);
    const prev = dates[agentId] ?? "";
    setDates((m) => ({ ...m, [agentId]: date }));
    const res = await fetch("/api/theme-birthdays", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId, date }),
    }).catch(() => null);
    if (!res?.ok) {
      setDates((m) => ({ ...m, [agentId]: prev }));
      setErr("L'enregistrement a échoué, réessaie.");
    }
  }

  const count = Object.values(dates).filter(Boolean).length;
  return (
    <details className="text-xs border-t border-white/[0.08] pt-4">
      <summary className="cursor-pointer select-none text-sm font-medium">
        Anniversaires des agents <span className="text-[rgb(var(--muted))] font-normal">({count} date{count > 1 ? "s" : ""})</span>
      </summary>
      <p className="text-[rgb(var(--muted))] mt-1.5 mb-3">
        Le jour de son anniversaire, de minuit à minuit, l&apos;agent voit le thème Anniversaire avec son prénom sur la
        guirlande, rien que pour lui (même si aucun thème n&apos;est allumé). Seuls le jour et le mois comptent.
      </p>
      {err && <p className="text-[rgb(var(--danger))] mb-2">{err}</p>}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {agents.map((a) => {
          const v = dates[a.id] ?? "";
          return (
            <div key={a.id} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 bg-white/[0.03]">
              <span className="flex-1 truncate">
                {a.firstName} {a.lastName}
                {v === today && <span className="ml-1.5 text-[rgb(var(--brand-400))]">· c&apos;est aujourd&apos;hui !</span>}
              </span>
              <input
                type="date"
                aria-label={`Anniversaire de ${a.firstName} ${a.lastName}`}
                value={v ? `${year}-${v}` : ""}
                onChange={(e) => save(a.id, e.target.value ? e.target.value.slice(5) : "")}
                className="bg-transparent border border-white/10 rounded-md px-1.5 py-1 text-xs [color-scheme:dark]"
              />
              {v && (
                <button onClick={() => save(a.id, "")} className="text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] px-1" aria-label="Effacer la date">
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
    </details>
  );
}
