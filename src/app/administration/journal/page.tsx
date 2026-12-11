"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageShell, PageHeader } from "@/components/PageShell";
import { usePermissions } from "@/lib/use-permissions";
import { useDialog } from "@/components/DialogProvider";
import { useToast } from "@/components/ToastProvider";
import { ArrowLeft, ChevronLeft, ChevronRight, PlusCircle, Pencil, Trash2, LogIn, Eraser, Search, Download, RotateCcw, X, Archive } from "lucide-react";
import LabeledSelect from "@/components/LabeledSelect";

type LogRow = {
  id: string;
  actorId: string | null;
  actorName: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "LOGIN";
  entityType: string;
  summary: string;
  createdAt: string;
};

const ACTION_STYLE: Record<LogRow["action"], { icon: typeof PlusCircle; color: string; label: string }> = {
  CREATE: { icon: PlusCircle, color: "text-[rgb(var(--success))]", label: "Création" },
  UPDATE: { icon: Pencil, color: "text-[rgb(var(--brand-400))]", label: "Modification" },
  DELETE: { icon: Trash2, color: "text-[rgb(var(--danger))]", label: "Suppression" },
  LOGIN: { icon: LogIn, color: "text-[rgb(var(--muted))]", label: "Connexion" },
};

type AgentOpt = { id: string; name: string; avatarUrl: string | null; active: boolean };

// Noms des types d'action, en français.
const TYPE_LABELS: Record<string, string> = {
  Sale: "Ventes",
  GarageSale: "Garages",
  Expense: "Dépenses",
  Agent: "Agents",
  Absence: "Absences",
  Sanction: "Sanctions",
  Client: "Fiches client",
  Journal: "Journal",
};
const typeLabel = (t: string) => TYPE_LABELS[t] ?? t;

type Period = "all" | "today" | "yesterday" | "week" | "7d" | "30d" | "custom";
const PERIODS: { value: Period; label: string }[] = [
  { value: "all", label: "Toute la période" },
  { value: "today", label: "Aujourd'hui" },
  { value: "yesterday", label: "Hier" },
  { value: "week", label: "Cette semaine" },
  { value: "7d", label: "7 derniers jours" },
  { value: "30d", label: "30 derniers jours" },
  { value: "custom", label: "Dates précises…" },
];

/** Bornes [from, to[ de la période, à l'heure de l'ordinateur. */
function periodRange(p: Period, customFrom: string, customTo: string): { from?: string; to?: string } {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOf(new Date());
  const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  switch (p) {
    case "today":
      return { from: today.toISOString() };
    case "yesterday":
      return { from: add(today, -1).toISOString(), to: today.toISOString() };
    case "week": {
      const monday = add(today, -((today.getDay() + 6) % 7));
      return { from: monday.toISOString() };
    }
    case "7d":
      return { from: add(today, -6).toISOString() };
    case "30d":
      return { from: add(today, -29).toISOString() };
    case "custom": {
      const r: { from?: string; to?: string } = {};
      if (customFrom) r.from = new Date(`${customFrom}T00:00:00`).toISOString();
      if (customTo) r.to = add(new Date(`${customTo}T00:00:00`), 1).toISOString();
      return r;
    }
    default:
      return {};
  }
}

function dayLabel(d: Date) {
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(new Date()) - startOf(d)) / 86400000);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return "Hier";
  const s = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function AuditLogPage() {
  const { has } = usePermissions();
  const isAdmin = has("journal");
  const { confirm } = useDialog();
  const toast = useToast();
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);
  const [agents, setAgents] = useState<AgentOpt[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [period, setPeriod] = useState<Period>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isPatron, setIsPatron] = useState(false);
  const [tab, setTab] = useState<"journal" | "archives">("journal");
  const [archivedBefore, setArchivedBefore] = useState<string | null>(null);
  const [archivedCount, setArchivedCount] = useState(0);
  const [archiving, setArchiving] = useState(false);
  const pageSize = 50;

  useEffect(() => {
    fetch("/api/my-profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { grade?: string } | null) => setIsPatron(d?.grade === "Patron"))
      .catch(() => {});
  }, []);

  function filterParams() {
    const params = new URLSearchParams();
    if (actionFilter) params.set("action", actionFilter);
    if (entityFilter) params.set("entityType", entityFilter);
    if (agentFilter) params.set("actorId", agentFilter);
    if (q) params.set("q", q);
    const r = periodRange(period, customFrom, customTo);
    if (r.from) params.set("from", r.from);
    if (r.to) params.set("to", r.to);
    if (tab === "archives") params.set("archives", "1");
    return params;
  }

  function load() {
    setLoading(true);
    const params = filterParams();
    params.set("page", String(page));
    fetch(`/api/audit-log?${params}`).then(async (res) => {
      if (res.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setLogs(data.logs);
      setTotal(data.total);
      setEntityTypes(data.entityTypes);
      setAgents(data.agents ?? []);
      setArchivedBefore(data.archivedBefore ?? null);
      setArchivedCount(data.archivedCount ?? 0);
      setLoading(false);
    });
  }

  const filterKey = [tab, actionFilter, entityFilter, agentFilter, q, period, customFrom, customTo].join("|");
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterKey]);

  useEffect(() => {
    setPage(0);
  }, [filterKey]);

  // Débounce : évite un appel réseau à chaque frappe pendant la recherche.
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const hasFilters = !!(actionFilter || entityFilter || agentFilter || q || period !== "all");
  function resetFilters() {
    setActionFilter("");
    setEntityFilter("");
    setAgentFilter("");
    setQInput("");
    setQ("");
    setPeriod("all");
    setCustomFrom("");
    setCustomTo("");
  }

  // Export du résultat filtré en tableau (fichier .csv, ouvrable dans Excel).
  async function exportCsv() {
    setExporting(true);
    const params = filterParams();
    params.set("all", "1");
    const res = await fetch(`/api/audit-log?${params}`).catch(() => null);
    setExporting(false);
    if (!res?.ok) {
      toast("Export impossible.", "error");
      return;
    }
    const data = (await res.json()) as { logs: LogRow[] };
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      ["Date", "Heure", "Agent", "Action", "Type", "Détail"].map(esc).join(";"),
      ...data.logs.map((l) => {
        const d = new Date(l.createdAt);
        return [
          d.toLocaleDateString("fr-FR"),
          d.toLocaleTimeString("fr-FR"),
          l.actorName,
          ACTION_STYLE[l.action]?.label ?? l.action,
          typeLabel(l.entityType),
          l.summary,
        ]
          .map((v) => esc(String(v)))
          .join(";");
      }),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tab === "archives" ? "archives-" : ""}journal-arcadius-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function handleArchive() {
    const ok = await confirm(
      "Archiver le journal ? Toutes les actions jusqu'à maintenant passeront dans l'onglet « Archives ». Rien n'est effacé, tu pourras toujours les consulter.",
      { confirmLabel: "Archiver" }
    );
    if (!ok) return;
    setArchiving(true);
    const res = await fetch("/api/audit-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "archive" }),
    }).catch(() => null);
    setArchiving(false);
    if (res?.ok) {
      toast("Journal archivé.");
      setPage(0);
      load();
    } else {
      toast("Échec de l'archivage.", "error");
    }
  }

  async function handleClear() {
    const ok = await confirm("Vider tout le journal d'activité ? Cette action est irréversible.", {
      danger: true,
      confirmLabel: "Vider",
    });
    if (!ok) return;
    setClearing(true);
    const res = await fetch("/api/audit-log", { method: "DELETE" });
    setClearing(false);
    if (res.ok) {
      toast("Journal vidé.");
      load();
    } else {
      toast("Échec de la suppression.", "error");
    }
  }

  if (forbidden || !isAdmin) {
    return (
      <PageShell>
        <PageHeader title="Journal d'activité" subtitle="Accès réservé aux administrateurs" />
        <p className="text-sm text-[rgb(var(--muted))]">Tu n&apos;as pas accès à cette page.</p>
      </PageShell>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const agentById = new Map(agents.map((a) => [a.id, a]));

  // Lignes regroupées par jour.
  const groups: { day: string; rows: LogRow[] }[] = [];
  for (const log of logs) {
    const label = dayLabel(new Date(log.createdAt));
    const last = groups[groups.length - 1];
    if (last && last.day === label) last.rows.push(log);
    else groups.push({ day: label, rows: [log] });
  }

  return (
    <PageShell>
      <Link
        href="/administration"
        className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] mb-3"
      >
        <ArrowLeft size={13} />
        Administration
      </Link>
      <PageHeader
        title="Journal d'activité"
        subtitle={`${total} action${total > 1 ? "s" : ""}${hasFilters ? " trouvée" + (total > 1 ? "s" : "") : " enregistrée" + (total > 1 ? "s" : "")}`}
      />

      <div className="flex gap-1 mb-3 p-1 rounded-xl glass w-fit">
        {(
          [
            ["journal", "Journal"],
            ["archives", `Archives${archivedCount ? ` (${archivedCount})` : ""}`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`text-sm rounded-lg px-3.5 py-1.5 transition-colors ${
              tab === k
                ? "bg-[rgb(var(--brand-500)/0.2)] text-[rgb(var(--foreground))] shadow-[inset_0_0_0_1px_rgb(var(--brand-500)/0.45)]"
                : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "archives" && (
        <p className="text-xs text-[rgb(var(--muted))] mb-3">
          {archivedBefore
            ? `Actions enregistrées avant le ${new Date(archivedBefore).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}.`
            : "Aucune archive pour l'instant. Le patron peut archiver le journal depuis l'onglet « Journal »."}
        </p>
      )}

      <div className="flex gap-2 mb-3 flex-wrap items-center justify-between">
        <div className="flex gap-2 flex-wrap items-center">
          <LabeledSelect
            value={agentFilter}
            onChange={setAgentFilter}
            options={[
              { value: "", label: "Tous les agents" },
              ...agents.map((a) => ({ value: a.id, label: a.active ? a.name : `${a.name} (archivé)` })),
            ]}
          />
          <LabeledSelect
            value={actionFilter}
            onChange={setActionFilter}
            options={[
              { value: "", label: "Toutes les actions" },
              { value: "CREATE", label: "Créations" },
              { value: "UPDATE", label: "Modifications" },
              { value: "DELETE", label: "Suppressions" },
              { value: "LOGIN", label: "Connexions" },
            ]}
          />
          <LabeledSelect
            value={entityFilter}
            onChange={setEntityFilter}
            options={[{ value: "", label: "Tous les types" }, ...entityTypes.map((t) => ({ value: t, label: typeLabel(t) }))]}
          />
          <LabeledSelect value={period} onChange={(v) => setPeriod(v as Period)} options={PERIODS} />
          {period === "custom" && (
            <span className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))]">
              du
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="glass rounded-lg px-2 py-1.5 text-sm outline-none" />
              au
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="glass rounded-lg px-2 py-1.5 text-sm outline-none" />
            </span>
          )}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]" />
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Chercher (client, n° habitation, montant…)"
              className="glass rounded-lg pl-9 pr-8 py-2 text-sm outline-none w-72"
            />
            {qInput && (
              <button onClick={() => setQInput("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))]" aria-label="Effacer">
                <X size={13} />
              </button>
            )}
          </div>
          {hasFilters && (
            <button onClick={resetFilters} className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] px-2 py-2">
              <RotateCcw size={13} /> Réinitialiser
            </button>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <button
            onClick={exportCsv}
            disabled={exporting || total === 0}
            className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] hover:bg-white/[0.05] rounded-lg px-3 py-2 disabled:opacity-50"
            title="Télécharger le résultat (fichier pour Excel)"
          >
            <Download size={13} />
            {exporting ? "Export…" : "Exporter"}
          </button>
          {isPatron && tab === "journal" && (
            <button
              onClick={handleArchive}
              disabled={archiving || total === 0}
              className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] hover:bg-white/[0.05] rounded-lg px-3 py-2 disabled:opacity-50"
              title="Ranger toutes les actions actuelles dans l'onglet Archives"
            >
              <Archive size={13} />
              {archiving ? "Archivage…" : "Archiver le journal"}
            </button>
          )}
          {isPatron && (
            <button
              onClick={handleClear}
              disabled={clearing}
              className="flex items-center gap-1.5 text-xs text-[rgb(var(--danger))] hover:bg-[rgb(var(--danger)/0.1)] rounded-lg px-3 py-2 disabled:opacity-60"
            >
              <Eraser size={13} />
              {clearing ? "Suppression…" : "Vider le journal"}
            </button>
          )}
        </div>
      </div>

      <div className="card-hover glass-strong rounded-xl overflow-hidden border border-transparent">
        {loading ? (
          <p className="px-4 py-6 text-center text-sm text-[rgb(var(--muted))]">Chargement…</p>
        ) : logs.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-[rgb(var(--muted))]">
            {hasFilters ? "Aucune action ne correspond à ces filtres." : "Aucune action enregistrée."}
          </p>
        ) : (
          <div className="flex flex-col">
            {groups.map((g) => (
              <div key={g.day}>
                <p className="px-4 pt-4 pb-1.5 text-[11px] uppercase tracking-wide text-[rgb(var(--muted))] border-b border-white/[0.04]">
                  {g.day}
                  <span className="ml-2 normal-case tracking-normal opacity-70">
                    {g.rows.length} action{g.rows.length > 1 ? "s" : ""}
                  </span>
                </p>
                {g.rows.map((log) => {
                  const style = ACTION_STYLE[log.action];
                  const Icon = style.icon;
                  const who = log.actorId ? agentById.get(log.actorId) : undefined;
                  return (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 px-4 py-3 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] transition-colors"
                    >
                      <Icon size={15} className={`${style.color} shrink-0 mt-1`} />
                      <button
                        type="button"
                        onClick={() => log.actorId && setAgentFilter(log.actorId)}
                        title={log.actorId ? `Voir seulement les actions de ${log.actorName}` : undefined}
                        className="shrink-0 w-7 h-7 rounded-full overflow-hidden bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))] text-[11px] font-medium flex items-center justify-center"
                      >
                        {who?.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={who.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (log.actorName || "?")[0]
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">{log.summary}</p>
                        <p className="text-xs text-[rgb(var(--muted))] mt-0.5 flex items-center gap-2 flex-wrap">
                          <span>{new Date(log.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                          <button
                            type="button"
                            onClick={() => setEntityFilter(log.entityType)}
                            className="rounded-full px-2 py-0.5 bg-white/[0.05] hover:bg-white/[0.1] hover:text-[rgb(var(--foreground))]"
                            title="Voir seulement ce type"
                          >
                            {typeLabel(log.entityType)}
                          </button>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] disabled:opacity-30 p-1.5"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-xs text-[rgb(var(--muted))]">
            Page {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] disabled:opacity-30 p-1.5"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </PageShell>
  );
}
