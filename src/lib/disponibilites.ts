// Disponibilités des agents : une semaine type (lundi → dimanche) qui reste
// valable tout le temps, + une petite note. Stockée dans AppSetting
// (clé « dispo:<agentId> », valeur JSON) : aucune modification de la base.
//
// Un créneau = [jour, début, fin] : jour 0 = lundi … 6 = dimanche,
// début / fin en minutes depuis minuit (fin 1440 = minuit pile).

export type Slot = [day: number, start: number, end: number];
export type Dispo = { slots: Slot[]; note: string };

export const DISPO_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"] as const;
export const dispoKey = (agentId: string) => `dispo:${agentId}`;

export function parseDispo(raw: unknown): Dispo {
  let v: unknown = raw;
  if (typeof raw === "string") {
    try {
      v = JSON.parse(raw);
    } catch {
      v = null;
    }
  }
  const o = (v && typeof v === "object" ? v : {}) as { slots?: unknown; note?: unknown };
  const slots: Slot[] = [];
  if (Array.isArray(o.slots)) {
    for (const s of o.slots) {
      if (!Array.isArray(s) || s.length !== 3) continue;
      const [d, a, b] = s.map(Number);
      if (!Number.isInteger(d) || d < 0 || d > 6) continue;
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b > 1440 || b <= a) continue;
      slots.push([d, Math.round(a), Math.round(b)]);
    }
  }
  slots.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const note = typeof o.note === "string" ? o.note.trim().slice(0, 160) : "";
  return { slots: slots.slice(0, 60), note };
}

/** « 20:00 » ; 1440 → « 00:00 ». */
export function fmtMin(m: number) {
  const h = Math.floor(m / 60) % 24;
  return `${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** « 20:30 » → 1230 ; « 00:00 » en fin de créneau → 1440. */
export function parseTime(t: string, isEnd = false): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  if (v > 1440 || Number(m[2]) > 59) return null;
  return isEnd && v === 0 ? 1440 : v;
}
