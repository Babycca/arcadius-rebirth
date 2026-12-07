"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, ChevronRight } from "lucide-react";
import { fmtMin, type Slot } from "@/lib/disponibilites";

// Tableau de bord (design Glass) : les agents disponibles à l'heure actuelle,
// d'après la page Disponibilités. Calculé avec l'heure de l'ordinateur.
type Agent = { id: string; name: string; avatarUrl: string | null; slots: Slot[]; absentUntil: string | null; online?: "on" | "idle" | "off" };

function freeUntil(a: Agent): number | null {
  if (a.absentUntil) return null;
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  const min = d.getHours() * 60 + d.getMinutes();
  const s = a.slots.find(([sd, st, en]) => sd === day && min >= st && min < en);
  return s ? s[2] : null;
}

export default function DashboardDispoNow() {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    fetch("/api/disponibilites", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { agents?: Agent[] } | null) => setAgents(d?.agents ?? []))
      .catch(() => setAgents([]));
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const free = (agents ?? []).map((a) => ({ a, until: freeUntil(a) })).filter((x) => x.until !== null);
  const shown = free.slice(0, 6);

  return (
    <>
      <Link href="/disponibilites" className="flex items-center gap-2 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]">
        <span className="w-8 h-8 rounded-lg bg-[rgb(var(--brand-500)/0.16)] flex items-center justify-center">
          <CalendarClock size={15} className="text-[rgb(var(--brand-400))]" />
        </span>
        Dispo maintenant
        <ChevronRight size={14} className="ml-auto" />
      </Link>
      <span className="dg-big">{agents === null ? "…" : free.length}</span>
      <span className="text-xs text-[rgb(var(--muted))]">{free.length > 1 ? "agents disponibles" : "agent disponible"}</span>
      <div className="flex flex-col gap-1 mt-2 min-h-0">
        {agents !== null && free.length === 0 && <p className="text-xs text-[rgb(var(--muted))] italic">Personne de dispo pour l&apos;instant.</p>}
        {shown.map(({ a, until }) => (
          <div
            key={a.id}
            className={`dg-dispo-row${a.online === "on" ? "" : " away"}`}
            title={a.online === "on" ? "Dispo et sur le site" : a.online === "idle" ? "Dispo · inactif sur le site" : "Dispo · pas connecté"}
          >
            <span className="dg-dispo-av">
              {a.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.avatarUrl} alt="" />
              ) : (
                a.name[0]
              )}
            </span>
            <span className="flex-1 min-w-0 text-sm truncate">{a.name}</span>
            <span className="text-[11px] text-[rgb(var(--muted))] shrink-0">
              {a.online === "on" ? "" : a.online === "idle" ? "zZz · " : "déco · "}jusqu&apos;à {fmtMin(until as number)}
            </span>
          </div>
        ))}
        {free.length > shown.length && (
          <Link href="/disponibilites" className="text-xs text-[rgb(var(--brand-400))] mt-1">
            + {free.length - shown.length} autre{free.length - shown.length > 1 ? "s" : ""}
          </Link>
        )}
      </div>
    </>
  );
}
