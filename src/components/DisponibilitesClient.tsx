"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Clock, Pencil, Plus, X } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import LabeledSelect from "@/components/LabeledSelect";
import { DISPO_DAYS, dispoNow, fmtMin, parseTime, type Slot } from "@/lib/disponibilites";

type Agent = {
  id: string;
  name: string;
  avatarUrl: string | null;
  grade: string;
  slots: Slot[];
  note: string;
  absentUntil: string | null;
  online?: "on" | "idle" | "off";
};
type Data = { me: string; canEdit: boolean; agents: Agent[] };

const COLORS = ["#ec4899", "#8b5cf6", "#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#06b6d4", "#a855f7"];
const WEEK = 7; // onglet « Toute la semaine »

// Journée de 07:00 à 06:59 : avant 7h du matin, on est encore sur la veille.
function nowInfo() {
  return dispoNow();
}
function isFreeNow(a: Agent) {
  if (a.absentUntil) return false;
  const { day, min } = nowInfo();
  return a.slots.some(([d, s, e]) => d === day && min >= s && min < e);
}
function absentLabel(a: Agent) {
  if (!a.absentUntil) return "";
  const d = new Date(a.absentUntil);
  return `Absent jusqu'au ${d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}`;
}
function initials(n: string) {
  return n
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
// "on" = dispo et sur le site ; "away" = dispo mais pas connecté (ou inactif) :
// sans doute pas en jeu en ce moment ; "off" = pas dispo ; "abs" = absent.
function status(a: Agent): "abs" | "on" | "away" | "off" {
  if (a.absentUntil) return "abs";
  if (!isFreeNow(a)) return "off";
  return a.online === "on" ? "on" : "away";
}
function awayLabel(a: Agent) {
  return a.online === "idle" ? "Dispo · inactif sur le site" : "Dispo · pas connecté";
}

function Avatar({ a, i, size = 36 }: { a: Agent; i: number; size?: number }) {
  return (
    <span className={`dsp-av dsp-${status(a)}`} style={{ width: size, height: size, background: COLORS[i % COLORS.length] }}>
      {a.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.avatarUrl} alt="" />
      ) : (
        initials(a.name)
      )}
    </span>
  );
}

export default function DisponibilitesClient() {
  const toast = useToast();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [view, setView] = useState<number>(() => nowInfo().day);
  const [ficheId, setFicheId] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [from, setFrom] = useState("20:00");
  const [to, setTo] = useState("23:00");
  const [noteDraft, setNoteDraft] = useState("");
  const [, setTick] = useState(0);

  const load = useCallback(() => {
    fetch("/api/disponibilites", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Data) => {
        setData(d);
        setFicheId((cur) => cur ?? d.me);
      })
      .catch(() => setError(true));
  }, []);
  useEffect(load, [load]);
  // « Maintenant » se met à jour toute seule.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const agents = data?.agents ?? [];
  const canEdit = !!data?.canEdit;
  const fiche = agents.find((a) => a.id === (canEdit ? ficheId : data?.me)) ?? null;
  const ficheIndex = fiche ? agents.indexOf(fiche) : 0;
  useEffect(() => {
    setNoteDraft(fiche?.note ?? "");
    setAdding(null);
  }, [fiche?.id, fiche?.note]);

  // Même ordre que l'Administration partout (pas de tri par disponibilité).
  const sortedNow = agents;
  const freeCount = agents.filter(isFreeNow).length;
  const freeOnline = agents.filter((a) => status(a) === "on").length;

  async function save(agent: Agent, slots: Slot[], note: string) {
    const prev = data;
    setData((d) => (d ? { ...d, agents: d.agents.map((a) => (a.id === agent.id ? { ...a, slots, note } : a)) } : d));
    const res = await fetch("/api/disponibilites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: agent.id, slots, note }),
    }).catch(() => null);
    if (!res?.ok) {
      setData(prev);
      toast("Impossible d'enregistrer les horaires.", "error");
      return;
    }
    const saved = (await res.json()) as { slots: Slot[]; note: string };
    setData((d) => (d ? { ...d, agents: d.agents.map((a) => (a.id === agent.id ? { ...a, ...saved } : a)) } : d));
  }

  function addSlot(day: number) {
    if (!fiche) return;
    const s = parseTime(from);
    const e = parseTime(to, true);
    if (s === null || e === null || e <= s) {
      toast("Horaire invalide : la journée va de 07:00 à 07:00 le lendemain, la fin doit être après le début.", "error");
      return;
    }
    save(fiche, [...fiche.slots, [day, s, e]], fiche.note);
    setAdding(null);
  }
  function removeSlot(slot: Slot) {
    if (!fiche) return;
    save(
      fiche,
      fiche.slots.filter((x) => x !== slot),
      fiche.note
    );
  }

  if (error) return <p className="text-sm text-[rgb(var(--muted))]">Impossible de charger les disponibilités.</p>;
  if (!data) return <p className="text-sm text-[rgb(var(--muted))]">Chargement…</p>;

  const { day: today, min: nowMin } = nowInfo();
  const clock = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-5">
        {/* Dispo maintenant */}
        <div className="card-hover glass-strong rounded-xl p-5 border border-transparent">
          <h2 className="font-medium flex items-center gap-2 text-sm mb-3">
            <Clock size={15} /> Dispo maintenant · {clock}
          </h2>
          <p className="mb-3">
            <span className="font-heading text-2xl">{freeCount}</span>{" "}
            <span className="text-sm text-[rgb(var(--muted))]">{freeCount > 1 ? "agents disponibles" : "agent disponible"}</span>
            {freeCount > 0 && (
              <span className="block text-xs text-[rgb(var(--muted))] mt-0.5">
                dont <b className="text-[rgb(var(--success))]">{freeOnline} sur le site</b>
                {freeCount - freeOnline > 0 && (
                  <>
                    {" "}· <b className="text-amber-300">{freeCount - freeOnline} pas connecté{freeCount - freeOnline > 1 ? "s" : ""}</b>
                  </>
                )}
              </span>
            )}
          </p>
          <div className="flex flex-col gap-1">
            {sortedNow.map((a) => {
              const st = status(a);
              const todaySlots = a.slots.filter((s) => s[0] === today);
              return (
                <div key={a.id} className={`dsp-who dsp-row-${st}`}>
                  <Avatar a={a} i={agents.indexOf(a)} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium truncate">{a.name}</span>
                    <span className={`block text-xs truncate ${st === "abs" ? "text-red-300" : "text-[rgb(var(--muted))]"}`}>
                      {st === "abs"
                        ? absentLabel(a)
                        : todaySlots.length
                          ? `Aujourd'hui ${todaySlots.map(([, s, e]) => `${fmtMin(s)}–${fmtMin(e)}`).join(", ")}`
                          : "Pas dispo aujourd'hui"}
                    </span>
                  </span>
                  <span className={`dsp-tag dsp-tag-${st}`} title={st === "away" ? awayLabel(a) : undefined}>
                    {st === "abs" ? "Absent" : st === "on" ? "Dispo" : st === "away" ? (a.online === "idle" ? "Dispo · zZz" : "Dispo · déco") : "Pas dispo"}
                  </span>
                </div>
              );
            })}
            {agents.length === 0 && <p className="text-sm text-[rgb(var(--muted))]">Aucun agent.</p>}
          </div>
        </div>

        {/* Fiche horaires (admins / permission) — ou Mes horaires (lecture seule) */}
        {fiche && (
          <div className="card-hover glass-strong rounded-xl p-5 border border-transparent">
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <h2 className="font-medium flex items-center gap-2 text-sm">
                {canEdit ? <Pencil size={15} /> : <CalendarClock size={15} />}
                {canEdit ? "Fiche horaires —" : "Mes horaires"}
              </h2>
              {canEdit && (
                <LabeledSelect value={fiche.id} options={agents.map((a) => ({ value: a.id, label: a.name }))} onChange={setFicheId} />
              )}
              <span className="ml-auto text-[11px] text-[rgb(var(--muted))]">
                {canEdit ? "enregistré automatiquement ✓" : "lecture seule"}
              </span>
            </div>
            {fiche.absentUntil && (
              <p className="mb-2 text-xs text-red-300 flex items-center gap-2">
                <Avatar a={fiche} i={ficheIndex} size={22} /> {absentLabel(fiche)}
              </p>
            )}
            <div className="flex flex-col gap-1">
              {DISPO_DAYS.map((dayName, d) => {
                const slots = fiche.slots.filter((s) => s[0] === d);
                return (
                  <div key={dayName} className="dsp-day">
                    <span className={`text-sm font-medium ${d === today ? "text-[rgb(var(--brand-400))]" : ""}`}>{dayName}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {slots.length === 0 && <span className="text-xs italic text-[rgb(var(--muted))]">Pas dispo</span>}
                      {slots.map((s) => (
                        <span key={`${s[1]}-${s[2]}`} className="dsp-slot">
                          {fmtMin(s[1])} – {fmtMin(s[2])}
                          {canEdit && (
                            <button type="button" onClick={() => removeSlot(s)} aria-label="Retirer cet horaire">
                              <X size={12} />
                            </button>
                          )}
                        </span>
                      ))}
                      {canEdit &&
                        (adding === d ? (
                          <span className="inline-flex items-center gap-1.5">
                            <input type="time" step={900} value={from} onChange={(e) => setFrom(e.target.value)} className="glass rounded-lg px-2 py-1 text-xs outline-none" aria-label="Début" />
                            →
                            <input type="time" step={900} value={to} onChange={(e) => setTo(e.target.value)} className="glass rounded-lg px-2 py-1 text-xs outline-none" aria-label="Fin" />
                            <button type="button" onClick={() => addSlot(d)} className="dsp-ok">
                              OK
                            </button>
                            <button type="button" onClick={() => setAdding(null)} className="text-xs text-[rgb(var(--muted))]">
                              Annuler
                            </button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setAdding(d)} className="dsp-add">
                            <Plus size={12} /> horaire
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {(canEdit || fiche.note) && (
              <input
                value={noteDraft}
                readOnly={!canEdit}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={() => canEdit && noteDraft.trim() !== fiche.note && save(fiche, fiche.slots, noteDraft.trim())}
                onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                placeholder="Note visible par l'équipe (ex. dispo surtout le week-end)"
                maxLength={160}
                className="glass rounded-lg px-3 py-2 text-sm outline-none w-full mt-3"
              />
            )}
            <p className="mt-3 text-xs text-[rgb(var(--muted))]">
              {canEdit
                ? "Autant d'horaires que tu veux par jour. Tu peux remplir la fiche de chaque agent (permission « Gérer les disponibilités »)."
                : "Tes horaires sont remplis par un responsable. Un changement ? Demande à un admin."}
            </p>
          </div>
        )}
      </div>

      {/* Planning de l'équipe */}
      <div className="glass-strong rounded-xl p-5 border border-transparent">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <h2 className="font-medium flex items-center gap-2 text-sm">
            <CalendarClock size={15} /> Planning de l&apos;équipe — semaine type
          </h2>
          {canEdit && <span className="ml-auto text-[11px] text-[rgb(var(--muted))]">Clique sur un agent pour ouvrir sa fiche horaires</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 mb-4">
          <button type="button" onClick={() => setView(WEEK)} className={`dsp-tab ${view === WEEK ? "on" : ""}`}>
            Toute la semaine
          </button>
          {DISPO_DAYS.map((d, i) => (
            <button key={d} type="button" onClick={() => setView(i)} className={`dsp-tab ${view === i ? "on" : ""}`}>
              {d}
              {i === today ? " · aujourd'hui" : ""}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto overflow-y-hidden py-1">
          {view === WEEK ? (
            <div className="dsp-wgrid">
              <div className="dsp-whead">
                <div />
                {DISPO_DAYS.map((d, i) => (
                  <div key={d} className={`dsp-wh ${i === today ? "today" : ""}`}>
                    {d}
                  </div>
                ))}
              </div>
              {agents.map((a, i) => (
                <div
                  key={a.id}
                  className={`dsp-wrow dsp-row-${status(a)} ${canEdit ? "edit" : ""}`}
                  onClick={canEdit ? () => setFicheId(a.id) : undefined}
                >
                  <div className="dsp-name">
                    <Avatar a={a} i={i} size={28} />
                    <span className="min-w-0">
                      <span className="block text-sm truncate">{a.name}</span>
                      <span className="block text-[11px] text-[rgb(var(--muted))] truncate">{a.absentUntil ? absentLabel(a) : a.note || a.grade}</span>
                    </span>
                  </div>
                  {DISPO_DAYS.map((d, di) => {
                    const sl = a.slots.filter((s) => s[0] === di);
                    return (
                      <div key={d} className={`dsp-wc ${di === today ? "today" : ""}`}>
                        {sl.length ? sl.map((s) => <span key={`${s[1]}-${s[2]}`}>{`${fmtMin(s[1])}–${fmtMin(s[2])}`}</span>) : <i>—</i>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="dsp-grid">
              <div className="dsp-hours">
                {[0, 4, 8, 12, 16, 20, 24].map((h) => (
                  <span key={h}>{(h + 7) % 24}h</span>
                ))}
                {/* Repère de l'heure actuelle (seulement sur le jour d'aujourd'hui). */}
                {view === today && (
                  <b className="dsp-now-label" style={{ left: `${(nowMin / 1440) * 100}%` }}>
                    maintenant · {clock}
                  </b>
                )}
              </div>
              {agents.map((a, i) => (
                <div
                  key={a.id}
                  className={`dsp-row dsp-row-${status(a)} ${canEdit ? "edit" : ""}`}
                  onClick={canEdit ? () => setFicheId(a.id) : undefined}
                >
                  <div className="dsp-name">
                    <Avatar a={a} i={i} size={28} />
                    <span className="min-w-0">
                      <span className="block text-sm truncate">{a.name}</span>
                      <span className="block text-[11px] text-[rgb(var(--muted))] truncate">{a.absentUntil ? absentLabel(a) : a.grade}</span>
                    </span>
                  </div>
                  <div className="dsp-bar">
                    {a.slots
                      .filter((s) => s[0] === view)
                      .map((s) => (
                        <span key={`${s[1]}-${s[2]}`} className="dsp-seg" style={{ left: `${(s[1] / 1440) * 100}%`, width: `${((s[2] - s[1]) / 1440) * 100}%` }}>
                          {fmtMin(s[1])}–{fmtMin(s[2])}
                        </span>
                      ))}
                    {view === today && <span className="dsp-now" style={{ left: `${(nowMin / 1440) * 100}%` }} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-xs text-[rgb(var(--muted))]">
          <span className="dsp-leg dsp-leg-on">Disponible</span>
          <span className="dsp-leg dsp-leg-away">Dispo mais pas connecté</span>
          <span className="dsp-leg dsp-leg-abs">Absent (suivi des absences)</span>
          {view !== WEEK && <span className="dsp-leg dsp-leg-now">Heure actuelle</span>}
        </div>
      </div>
    </div>
  );
}
