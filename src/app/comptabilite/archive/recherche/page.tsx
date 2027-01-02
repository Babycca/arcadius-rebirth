"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Copy, Check, Pencil, Merge, AlertTriangle } from "lucide-react";
import { PageShell, PageHeader } from "@/components/PageShell";
import LabeledSelect from "@/components/LabeledSelect";
import { usePermissions } from "@/lib/use-permissions";
import { useCanEdit } from "@/lib/use-can-edit";
import { useDialog } from "@/components/DialogProvider";
import { useToast } from "@/components/ToastProvider";
import { garageDisplayType } from "@/lib/accounting/garage-types";

type SaleResult = {
  id: string;
  createdAt: string;
  agentId: string;
  agentName: string;
  date: string;
  houseNumber: string;
  priceAmount: number;
  clientName: string;
  clientPhone: string | null;
  weekId: string;
  isFormallyArchived: boolean;
};

type GarageResult = {
  id: string;
  createdAt: string;
  agentId: string;
  agentName: string;
  date: string;
  type: string;
  name: string | null;
  houseNumber: string;
  priceAmount: number;
  weekId: string;
  isFormallyArchived: boolean;
};

type LegacySaleResult = {
  id: string;
  archiveId: string;
  archiveLabel: string;
  agentName: string;
  date: string | null;
  houseNumber: string | null;
  priceAmount: number;
  clientName: string | null;
  clientPhone: string | null;
};

type Kind = "sale" | "garage" | "legacy";

// Une ligne du tableau, quel que soit son type.
type Row = {
  key: string;
  kind: Kind;
  date: string | null;
  house: string;
  client: string;
  phone: string;
  agent: string;
  week: string;
  price: number;
  href: string;
  detail?: string;
  createdAt?: string;
};

const KIND_LABEL: Record<Kind, string> = { sale: "Ventes", garage: "Garages", legacy: "Archives importées" };
const KIND_TAG: Record<Kind, string> = { sale: "Vente", garage: "Garage", legacy: "Importée" };
const KIND_TAG_CLASS: Record<Kind, string> = {
  sale: "bg-white/[0.06] text-[rgb(var(--muted))]",
  garage: "bg-purple-500/15 text-purple-300",
  legacy: "bg-amber-400/12 text-amber-300",
};

function destinationFor(weekId: string, agentId: string, isFormallyArchived: boolean) {
  return isFormallyArchived ? `/comptabilite/archive/${encodeURIComponent(weekId)}` : `/comptabilite/agents/${agentId}`;
}

// "2026-S48" → "S48" ; "Semaine 2026-S43 — du …" → "S43".
function shortWeek(s: string) {
  const m = s.match(/S\d{1,2}/);
  return m ? m[0] : s;
}

// Une fiche client = un nom + un numéro. Deux « Emy Gomez » avec des numéros
// différents font deux fiches ; les achats sans numéro ont leur propre fiche.
const normPhone = (p: string | null | undefined) => (p ?? "").replace(/\s+/g, "");
const clientKey = (name: string, phone: string) => `${name.trim().toLowerCase()}|${normPhone(phone)}`;

const money = (n: number) => `$${n.toLocaleString("fr-FR")}`;
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

// Même vente (ou même garage) notée par plusieurs agents : on ne garde que la
// première saisie. Affichage seulement, rien n'est supprimé.
function withoutDuplicates(rows: Row[]) {
  const first = new Map<string, Row>();
  const idOf = (r: Row) =>
    r.kind === "legacy"
      ? r.key
      : [r.kind, r.week, r.house.trim(), r.client.trim().toLowerCase(), r.price, r.detail ?? "", r.date?.slice(0, 10)].join("|");
  for (const r of rows) {
    const id = idOf(r);
    const kept = first.get(id);
    // Deux lignes du MÊME agent = deux saisies distinctes, on les garde.
    if (kept && kept.agent === r.agent) first.set(r.key, r);
    else if (!kept || (r.createdAt ?? "") < (kept.createdAt ?? "")) first.set(id, r);
  }
  return [...first.values()];
}

/** Surligne la partie recherchée dans un texte. */
function Hl({ text, q }: { text: string; q: string }) {
  if (!q || !text) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-[rgb(var(--brand-500)/0.3)] text-[rgb(var(--foreground))] rounded-[3px] px-px">
        {text.slice(i, i + q.length)}
      </mark>
      {text.slice(i + q.length)}
    </>
  );
}

function CopyPhone({ phone }: { phone: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard
          ?.writeText(phone)
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1200);
          })
          .catch(() => {});
      }}
      className="inline-flex items-center gap-1 text-[11px] text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] border border-white/[0.08] hover:border-[rgb(var(--brand-500)/0.6)] rounded-md px-1.5 py-0.5"
      title="Copier le numéro"
    >
      {done ? <Check size={11} /> : <Copy size={11} />}
      {done ? "Copié" : "Copier"}
    </button>
  );
}

const PERIODS = [
  { value: "all", label: "Toute la période" },
  { value: "30", label: "30 derniers jours" },
  { value: "90", label: "3 derniers mois" },
  { value: "year", label: "Cette année" },
];
const SORTS = [
  { value: "date", label: "Plus récent d'abord" },
  { value: "old", label: "Plus ancien d'abord" },
  { value: "price", label: "Prix le plus haut" },
  { value: "client", label: "Client (A → Z)" },
];

export default function AccountingSearchPage() {
  const router = useRouter();
  const { has } = usePermissions();
  const canSearch = has("rechercheComptabilite");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [agent, setAgent] = useState("");
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("date");
  const [kinds, setKinds] = useState<Set<Kind>>(new Set(["sale", "garage", "legacy"]));
  const [pick, setPick] = useState<string | null>(null);
  const [by, setBy] = useState<"client" | "agent">("client");
  const reqId = useRef(0);
  const { isAdmin } = useCanEdit();
  const { confirm } = useDialog();
  const toast = useToast();
  const [reload, setReload] = useState(0);
  // Fiche client en cours de correction (admins).
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [mergeInto, setMergeInto] = useState("");
  const [saving, setSaving] = useState(false);

  // Petite attente pendant la frappe pour ne pas lancer une recherche par lettre.
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!reload) setPick(null);
    if (query.length < 2) {
      setRows(null);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    fetch(`/api/accounting/search?by=${by}&q=${encodeURIComponent(query)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sales: SaleResult[]; garages: GarageResult[]; legacySales: LegacySaleResult[] } | null) => {
        if (id !== reqId.current) return;
        setLoading(false);
        if (!data) return;
        const all: Row[] = [
          ...data.sales.map((s) => ({
            key: `s-${s.id}`,
            kind: "sale" as const,
            date: s.date,
            createdAt: s.createdAt,
            house: s.houseNumber,
            client: s.clientName,
            phone: s.clientPhone ?? "",
            agent: s.agentName,
            week: shortWeek(s.weekId),
            price: s.priceAmount,
            href: destinationFor(s.weekId, s.agentId, s.isFormallyArchived),
          })),
          ...data.garages.map((g) => ({
            key: `g-${g.id}`,
            kind: "garage" as const,
            date: g.date,
            createdAt: g.createdAt,
            house: g.houseNumber,
            client: g.name || "—",
            phone: "",
            agent: g.agentName,
            week: shortWeek(g.weekId),
            price: g.priceAmount,
            href: destinationFor(g.weekId, g.agentId, g.isFormallyArchived),
            detail: garageDisplayType(g.type),
          })),
          ...data.legacySales.map((s) => ({
            key: `l-${s.id}`,
            kind: "legacy" as const,
            date: s.date,
            house: s.houseNumber ?? "",
            client: s.clientName || "—",
            phone: s.clientPhone ?? "",
            agent: s.agentName,
            week: shortWeek(s.archiveLabel),
            price: s.priceAmount,
            href: `/comptabilite/archive/legacy/${s.archiveId}`,
          })),
        ];
        setRows(all);
      })
      .catch(() => id === reqId.current && setLoading(false));
  }, [query, reload, by]);

  // Filtres agent + période (avant les types, pour compter chaque type).
  const base = useMemo(() => {
    if (!rows) return [];
    const now = Date.now();
    const yearStart = new Date(new Date().getFullYear(), 0, 1).getTime();
    const matching = rows.filter((r) => {
      if (agent && r.agent !== agent) return false;
      if (period !== "all") {
        if (!r.date) return false;
        const t = new Date(r.date).getTime();
        if (period === "year" ? t < yearStart : now - t > Number(period) * 86400000) return false;
      }
      return true;
    });
    // En recherche par agent (ou filtre agent), on montre tout ce qu'il a noté.
    return by === "agent" || agent ? matching : withoutDuplicates(matching);
  }, [rows, agent, period, by]);

  const typed = useMemo(() => base.filter((r) => kinds.has(r.kind)), [base, kinds]);

  // Fiches client : regroupe les achats par nom de client.
  const clients = useMemo(() => {
    const map = new Map<
      string,
      { key: string; name: string; phone: string; count: number; total: number; houses: string[]; last: string }
    >();
    for (const r of typed) {
      if (r.client === "—") continue;
      const k = clientKey(r.client, r.phone);
      const c = map.get(k) ?? { key: k, name: r.client, phone: r.phone.trim(), count: 0, total: 0, houses: [], last: "" };
      c.count++;
      c.total += r.price;
      if (r.house && !c.houses.includes(r.house)) c.houses.push(r.house);
      if (r.date && r.date > c.last) c.last = r.date;
      map.set(k, c);
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [typed]);

  const shown = useMemo(() => {
    const list = pick ? typed.filter((r) => clientKey(r.client, r.phone) === pick) : [...typed];
    const d = (r: Row) => r.date ?? "";
    list.sort((a, b) =>
      sort === "price"
        ? b.price - a.price
        : sort === "old"
          ? d(a).localeCompare(d(b))
          : sort === "client"
            ? a.client.localeCompare(b.client, "fr")
            : d(b).localeCompare(d(a))
    );
    return list;
  }, [typed, pick, sort]);

  const agentOptions = useMemo(
    () => [...new Set((rows ?? []).map((r) => r.agent))].sort((a, b) => a.localeCompare(b, "fr")),
    [rows]
  );

  if (!canSearch) {
    return (
      <PageShell>
        <PageHeader title="Recherche Comptabilité" subtitle="Accès réservé" />
        <p className="text-sm text-[rgb(var(--muted))]">Tu n&apos;as pas accès à cette page.</p>
      </PageShell>
    );
  }

  const total = shown.reduce((n, r) => n + r.price, 0);
  const searching = query.length >= 2;

  function startEdit(c: { name: string; phone: string }) {
    setEditKey(clientKey(c.name, c.phone));
    setEditName(c.name);
    setEditPhone(c.phone);
    setMergeInto("");
  }

  async function saveClient(fromName: string, fromPhone: string) {
    const target = mergeInto ? clients.find((c) => c.key === mergeInto) : undefined;
    // Même nom + même numéro qu'une autre fiche → les deux n'en feront plus qu'une.
    const joins = !target && clients.find((c) => c.key === clientKey(editName, editPhone) && c.key !== clientKey(fromName, fromPhone));
    const ok = await confirm(
      target
        ? `Fusionner « ${fromName} » avec « ${target.name} » ? Tous ses achats passeront au nom de ${target.name}${
            target.phone ? ` (${target.phone})` : ""
          }.`
        : joins
          ? `Une fiche « ${joins.name} »${joins.phone ? ` (${joins.phone})` : ""} existe déjà : les achats de cette fiche y seront rattachés et les deux n'en feront plus qu'une. Continuer ?`
          : `Appliquer la correction à tous les achats de « ${fromName} »${fromPhone ? ` (${fromPhone})` : " (sans numéro)"} ?`,
      { confirmLabel: target || joins ? "Fusionner" : "Corriger" }
    );
    if (!ok) return;
    setSaving(true);
    const res = await fetch("/api/accounting/clients", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        target
          ? { fromName, fromPhone, toName: target.name, toPhone: target.phone, merge: true }
          : { fromName, fromPhone, toName: editName, toPhone: editPhone, merge: !!joins }
      ),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      toast("La correction n'a pas pu être enregistrée.", "error");
      return;
    }
    const data = (await res.json()) as { count: number };
    toast(
      `${target || joins ? "Fiches fusionnées" : "Fiche corrigée"} — ${data.count} achat${data.count > 1 ? "s" : ""} mis à jour.`
    );
    setEditKey(null);
    setPick(null);
    setReload((n) => n + 1);
  }

  function toggleKind(k: Kind) {
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) {
        if (next.size > 1) next.delete(k);
      } else next.add(k);
      return next;
    });
  }

  return (
    <PageShell>
      <PageHeader
        title="Recherche Comptabilité"
        subtitle="Cherche un client (nom, n° d'habitation, téléphone) ou toutes les ventes d'un agent, à travers toutes les semaines, archivées ou non"
      />

      <div className="flex items-center gap-2 mb-2.5">
        <span className="text-xs text-[rgb(var(--muted))]">Chercher un</span>
        <div className="flex gap-1 p-1 rounded-xl glass">
          {(
            [
              ["client", "Client"],
              ["agent", "Agent"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => {
                setBy(k);
                setAgent("");
              }}
              className={`text-sm rounded-lg px-3.5 py-1 transition-colors ${
                by === k
                  ? "bg-[rgb(var(--brand-500)/0.2)] text-[rgb(var(--foreground))] shadow-[inset_0_0_0_1px_rgb(var(--brand-500)/0.45)]"
                  : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mb-3">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={by === "agent" ? "Nom de l'agent…" : "Nom du client, n° d'habitation ou téléphone…"}
          className="glass rounded-xl pl-11 pr-11 py-3 text-[15px] w-full outline-none border border-[rgb(var(--brand-500)/0.4)] focus:border-[rgb(var(--brand-500))]"
        />
        {q && (
          <button
            onClick={() => setQ("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] hover:bg-white/[0.06]"
            aria-label="Effacer"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {searching && (
        <div className="flex flex-wrap gap-2 items-center mb-5">
          <LabeledSelect
            value={agent}
            onChange={setAgent}
            options={[{ value: "", label: "Tous les agents" }, ...agentOptions.map((a) => ({ value: a, label: a }))]}
          />
          <LabeledSelect value={period} onChange={setPeriod} options={PERIODS} />
          {(Object.keys(KIND_LABEL) as Kind[]).map((k) => {
            const on = kinds.has(k);
            return (
              <button
                key={k}
                onClick={() => toggleKind(k)}
                className={`text-[13px] rounded-full px-3 py-1.5 border transition-colors ${
                  on
                    ? "bg-[rgb(var(--brand-500)/0.18)] border-[rgb(var(--brand-500)/0.45)] text-[rgb(var(--foreground))]"
                    : "bg-white/[0.03] border-white/[0.08] text-[rgb(var(--muted))]"
                }`}
              >
                {KIND_LABEL[k]}
                <span className="ml-1.5 opacity-70">{base.filter((r) => r.kind === k).length}</span>
              </button>
            );
          })}
          <span className="flex-1" />
          <LabeledSelect value={sort} onChange={setSort} options={SORTS} />
        </div>
      )}

      {loading && <p className="text-sm text-[rgb(var(--muted))] text-center">Recherche…</p>}

      {searching && rows && !loading && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Clients trouvés", value: String(pick ? 1 : clients.length) },
              { label: "Achats", value: String(shown.length) },
              { label: "Total", value: money(total), accent: true },
              { label: "Panier moyen", value: shown.length ? money(Math.round(total / shown.length)) : "—" },
            ].map((s) => (
              <div key={s.label} className="card-hover glass-strong rounded-xl px-4 py-3">
                <p className="text-xs text-[rgb(var(--muted))]">{s.label}</p>
                <p className={`text-xl font-semibold mt-0.5 ${s.accent ? "text-[rgb(var(--brand-400))]" : ""}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {clients.length > 0 && (
            <>
              <p className="text-xs text-[rgb(var(--muted))] mb-2.5">
                {pick ? "Fiche client — clique à nouveau pour tout revoir" : "Clients — clique sur une fiche pour ne voir que ses achats"}
              </p>
              <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
                {clients.map((c) => {
                  const k = c.key;
                  // Autres fiches avec le même nom (autre numéro ou sans numéro).
                  const homonyms = clients.filter((o) => o.key !== k && o.name.toLowerCase() === c.name.toLowerCase());
                  const on = pick === k;
                  return (
                    <div
                      key={k}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPick(on ? null : k)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setPick(on ? null : k))}
                      className={`group relative cursor-pointer card-hover glass-strong rounded-xl px-4 py-3.5 text-left border transition-all hover:-translate-y-0.5 ${
                        on ? "border-[rgb(var(--brand-500))]" : "border-transparent hover:border-[rgb(var(--brand-500)/0.4)]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))]">
                          {c.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            <Hl text={c.name} q={query} />
                          </p>
                          <p className="text-xs text-[rgb(var(--muted))] truncate">
                            {c.phone ? <Hl text={c.phone} q={query} /> : "Pas de téléphone"}
                          </p>
                        </div>
                        {c.count >= 3 && (
                          <span className="ml-auto shrink-0 text-[10px] rounded-full px-2 py-0.5 bg-[rgb(var(--success)/0.15)] text-[rgb(var(--success))]">
                            Client fidèle
                          </span>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(c);
                            }}
                            className={`${c.count >= 3 ? "" : "ml-auto"} shrink-0 p-1.5 rounded-lg text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] hover:bg-white/[0.06] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity`}
                            title="Corriger la fiche"
                            aria-label="Corriger la fiche"
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                      </div>
                      {homonyms.length > 0 && (
                        <p className="mt-2 text-[11px] text-amber-300 flex items-center gap-1">
                          <AlertTriangle size={11} /> {homonyms.length + 1} fiches avec ce nom
                        </p>
                      )}
                      <div className="flex justify-between mt-3 text-[13px]">
                        <span>
                          {c.count} achat{c.count > 1 ? "s" : ""}
                        </span>
                        <span className="font-semibold text-[rgb(var(--brand-400))]">{money(c.total)}</span>
                      </div>
                      <p className="text-xs text-[rgb(var(--muted))] mt-1 truncate">
                        {c.houses.map((h) => `#${h}`).join(", ")}
                        {c.last ? ` · dernier le ${fmtDate(c.last)}` : ""}
                      </p>
                      {editKey === k && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                          className="mt-3 pt-3 border-t border-white/[0.08] flex flex-col gap-2 cursor-default"
                        >
                          <label className="text-[11px] text-[rgb(var(--muted))]">
                            Nom
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              disabled={!!mergeInto}
                              className="glass rounded-lg px-2.5 py-1.5 text-sm w-full outline-none mt-0.5 disabled:opacity-40"
                            />
                          </label>
                          <label className="text-[11px] text-[rgb(var(--muted))]">
                            Téléphone
                            <input
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              disabled={!!mergeInto}
                              placeholder="Aucun"
                              className="glass rounded-lg px-2.5 py-1.5 text-sm w-full outline-none mt-0.5 disabled:opacity-40"
                            />
                          </label>
                          {homonyms.some((o) => o.phone) && !mergeInto && (
                            <div className="flex flex-wrap gap-1 items-center text-[11px] text-[rgb(var(--muted))]">
                              Numéro d&apos;une autre fiche :
                              {[...new Set(homonyms.map((o) => o.phone).filter(Boolean))].map((p) => (
                                <button
                                  key={p}
                                  type="button"
                                  onClick={() => setEditPhone(p)}
                                  className={`text-[11px] rounded-full px-2 py-0.5 border ${
                                    editPhone === p
                                      ? "border-[rgb(var(--brand-500))] text-[rgb(var(--foreground))]"
                                      : "border-white/[0.1] text-[rgb(var(--muted))]"
                                  }`}
                                >
                                  {p}
                                </button>
                              ))}
                            </div>
                          )}
                          {clients.length > 1 && (
                            <div className="text-[11px] text-[rgb(var(--muted))]">
                              <p className="flex items-center gap-1 mb-0.5">
                                <Merge size={11} /> Doublon ? Fusionner avec
                              </p>
                              <LabeledSelect
                                fullWidth
                                value={mergeInto}
                                onChange={setMergeInto}
                                options={[
                                  { value: "", label: "— Pas de fusion —" },
                                  ...clients
                                    .filter((o) => o.key !== k)
                                    .map((o) => ({
                                      value: o.key,
                                      label: o.phone ? `${o.name} (${o.phone})` : `${o.name} (sans numéro)`,
                                    })),
                                ]}
                              />
                            </div>
                          )}
                          <div className="flex justify-end gap-2 mt-1">
                            <button
                              type="button"
                              onClick={() => setEditKey(null)}
                              className="text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] px-2.5 py-1.5"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              disabled={saving || (!mergeInto && !editName.trim())}
                              onClick={() => saveClient(c.name, c.phone)}
                              className="text-xs rounded-lg px-3 py-1.5 bg-[rgb(var(--brand-500))] text-white disabled:opacity-50"
                            >
                              {saving ? "…" : mergeInto ? "Fusionner" : "Enregistrer"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <p className="text-xs text-[rgb(var(--muted))] mb-2.5">
            {shown.length ? `Détail — ${shown.length} ligne${shown.length > 1 ? "s" : ""}` : ""}
          </p>
          <div className="card-hover glass-strong rounded-xl overflow-hidden border border-transparent">
            {shown.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[rgb(var(--muted))]">Aucun résultat avec ces filtres.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-[rgb(var(--muted))] border-b border-white/[0.08]">
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-3 py-3 font-medium">Type</th>
                      <th className="px-3 py-3 font-medium">N°</th>
                      <th className="px-3 py-3 font-medium">Client</th>
                      <th className="px-3 py-3 font-medium">Téléphone</th>
                      <th className="px-3 py-3 font-medium">Agent</th>
                      <th className="px-3 py-3 font-medium">Semaine</th>
                      <th className="px-4 py-3 font-medium text-right">Prix</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr
                        key={r.key}
                        onClick={() => router.push(r.href)}
                        className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.035] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <td className="px-4 py-2.5">{fmtDate(r.date)}</td>
                        <td className="px-3 py-2.5">
                          <span className={`text-[11px] rounded-full px-2 py-0.5 ${KIND_TAG_CLASS[r.kind]}`} title={r.detail}>
                            {KIND_TAG[r.kind]}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">{r.house ? <>#<Hl text={r.house} q={query} /></> : "—"}</td>
                        <td className="px-3 py-2.5">
                          <Hl text={r.client} q={query} />
                        </td>
                        <td className="px-3 py-2.5 text-[rgb(var(--muted))]">
                          {r.phone ? (
                            <span className="inline-flex items-center gap-2">
                              <Hl text={r.phone} q={query} />
                              <CopyPhone phone={r.phone} />
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <Hl text={r.agent} q={query} />
                        </td>
                        <td className="px-3 py-2.5 text-[rgb(var(--muted))]">{r.week}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[rgb(var(--brand-400))]">{money(r.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {!searching && (
        <p className="text-sm text-[rgb(var(--muted))] text-center mt-6">Tape au moins 2 caractères pour chercher.</p>
      )}
    </PageShell>
  );
}
