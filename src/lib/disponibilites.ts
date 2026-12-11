// Disponibilités des agents : une semaine type (lundi → dimanche) qui reste
// valable tout le temps, + une petite note. Stockée dans AppSetting
// (clé « dispo:<agentId> », valeur JSON) : aucune modification de la base.
//
// Une journée va de 07:00 au lendemain 06:59 (journée « RP ») : un créneau
// 23:00 → 02:00 reste sur le même jour.
// Un créneau = [jour, début, fin] : jour 0 = lundi … 6 = dimanche,
// début / fin en minutes depuis 07:00 (0 = 07:00, 1020 = minuit, 1440 = 07:00 le lendemain).
//
// Les anciennes fiches (v1, minutes depuis minuit) sont converties à la
// lecture : un créneau qui commence avant 07:00 passe sur la veille, puis
// les créneaux qui se suivent sont réunis (11:00–00:00 + 00:00–02:00 → 11:00–02:00).

export type Slot = [day: number, start: number, end: number];
export type Dispo = { v: 2; slots: Slot[]; note: string };

/** Heure de début d'une journée, en minutes depuis minuit. */
export const DAY_START = 7 * 60;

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
  const o = (v && typeof v === "object" ? v : {}) as { v?: unknown; slots?: unknown; note?: unknown };
  const isV2 = o.v === 2;
  let slots: Slot[] = [];
  if (Array.isArray(o.slots)) {
    for (const s of o.slots) {
      if (!Array.isArray(s) || s.length !== 3) continue;
      const [d, a, b] = s.map(Number);
      if (!Number.isInteger(d) || d < 0 || d > 6) continue;
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b > 1440 || b <= a) continue;
      if (isV2) {
        slots.push([d, Math.round(a), Math.round(b)]);
        continue;
      }
      // Ancien format (minutes depuis minuit) → minutes depuis 07:00.
      const A = Math.round(a);
      const B = Math.round(b);
      const prev = (d + 6) % 7;
      if (B <= DAY_START) slots.push([prev, A + 1440 - DAY_START, B + 1440 - DAY_START]);
      else if (A >= DAY_START) slots.push([d, A - DAY_START, B - DAY_START]);
      else {
        // À cheval sur 07:00 : une partie sur la veille, le reste sur le jour.
        slots.push([prev, A + 1440 - DAY_START, 1440]);
        slots.push([d, 0, B - DAY_START]);
      }
    }
  }
  slots = mergeSlots(slots);
  const note = typeof o.note === "string" ? o.note.trim().slice(0, 160) : "";
  return { v: 2, slots: slots.slice(0, 60), note };
}

/** Trie et réunit les créneaux d'un même jour qui se suivent ou se chevauchent. */
export function mergeSlots(list: Slot[]): Slot[] {
  const sorted = [...list].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const out: Slot[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && last[0] === s[0] && s[1] <= last[2]) last[2] = Math.max(last[2], s[2]);
    else out.push([s[0], s[1], s[2]]);
  }
  return out;
}

/** Jour (0 = lundi) et minutes depuis 07:00, pour l'heure donnée. Avant 07:00, on est encore sur la veille. */
export function dispoNow(d = new Date()) {
  const clock = d.getHours() * 60 + d.getMinutes();
  const day = (d.getDay() + 6) % 7;
  return clock < DAY_START
    ? { day: (day + 6) % 7, min: clock + 1440 - DAY_START }
    : { day, min: clock - DAY_START };
}

/** Minutes depuis 07:00 → heure affichée : 0 → « 07:00 », 1020 → « 00:00 », 1440 → « 07:00 ». */
export function fmtMin(m: number) {
  const c = (m + DAY_START) % 1440;
  return `${String(Math.floor(c / 60)).padStart(2, "0")}:${String(c % 60).padStart(2, "0")}`;
}

/** « 20:30 » → minutes depuis 07:00 ; « 07:00 » en fin de créneau → 1440 (le lendemain matin). */
export function parseTime(t: string, isEnd = false): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  if (v > 1440 || Number(m[2]) > 59) return null;
  const off = (v - DAY_START + 1440) % 1440;
  return isEnd && off === 0 ? 1440 : off;
}
