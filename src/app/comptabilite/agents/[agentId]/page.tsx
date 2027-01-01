"use client";

import { use, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Copy, Check, X, Receipt } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import PresenceIndicator from "@/components/PresenceIndicator";
import ReassignSaleButton from "@/components/ReassignSaleButton";
import GradeSelect from "@/components/GradeSelect";
import Tooltip from "@/components/Tooltip";
import ClientNameInput from "@/components/ClientNameInput";
import { usePermissions } from "@/lib/use-permissions";
import { useDialog } from "@/components/DialogProvider";
import { GARAGE_TYPES, garageDisplayType, garageDisplayHouse, isManualInvoice, manualInvoiceLabel } from "@/lib/accounting/garage-types";
import { useCanEdit } from "@/lib/use-can-edit";

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  AGENT: "Agent",
};

type Sale = {
  id: string;
  agentId: string;
  date: string;
  houseNumber: string;
  priceAmount: number;
  clientName: string;
  clientPhone: string | null;
};

type GarageSale = {
  id: string;
  type: string;
  name: string | null;
  houseNumber: string;
  priceAmount: number;
  date: string;
};

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

export default function AgentWeekDetailPage({
  params,
}: {
  params: Promise<{ agentId: string }>;
}) {
  const { agentId } = use(params);
  const { has } = usePermissions();
  const canAjouter = has("ventesAjouter");
  const canTransferer = has("ventesTransferer");
  const canModifier = has("ventesSupprimer");
  const showActionsColumn = canTransferer || canModifier || canAjouter;
  const { confirm } = useDialog();
  const { isAdmin } = useCanEdit();
  // Facture manuelle (admins) : enchères, etc.
  const [showInvoice, setShowInvoice] = useState(false);
  const [invLabel, setInvLabel] = useState("");
  const [invDate, setInvDate] = useState(todayInputValue());
  const [invPrice, setInvPrice] = useState("");
  const [invSaving, setInvSaving] = useState(false);
  const [invError, setInvError] = useState<string | null>(null);
  // Garage saisi pour cet agent (permission "ventesAjouter").
  const [showGarage, setShowGarage] = useState(false);
  const [garType, setGarType] = useState(GARAGE_TYPES[0]);
  const [garName, setGarName] = useState("");
  const [garHouseNumber, setGarHouseNumber] = useState("");
  const [garDate, setGarDate] = useState(todayInputValue());
  const [garPrice, setGarPrice] = useState("");
  const [garSaving, setGarSaving] = useState(false);
  const [garError, setGarError] = useState<string | null>(null);
  const [editGarageLabel, setEditGarageLabel] = useState("");
  const [editGarageDate, setEditGarageDate] = useState("");
  const [agentName, setAgentName] = useState("");
  const [agentAvatarUrl, setAgentAvatarUrl] = useState<string | null>(null);
  const [agentGrade, setAgentGrade] = useState("");
  const [agentRole, setAgentRole] = useState("");
  const [sales, setSales] = useState<Sale[]>([]);
  const [garages, setGarages] = useState<GarageSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [isAbsentToday, setIsAbsentToday] = useState(false);

  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(todayInputValue());
  const [houseNumber, setHouseNumber] = useState("");
  const [priceAmount, setPriceAmount] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editHouseNumber, setEditHouseNumber] = useState("");
  const [editPriceAmount, setEditPriceAmount] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientPhone, setEditClientPhone] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const [editingGarageId, setEditingGarageId] = useState<string | null>(null);
  const [editGarageType, setEditGarageType] = useState(GARAGE_TYPES[0]);
  const [editGarageName, setEditGarageName] = useState("");
  const [editGarageHouseNumber, setEditGarageHouseNumber] = useState("");
  const [editGaragePriceAmount, setEditGaragePriceAmount] = useState("");
  const [editGarageError, setEditGarageError] = useState<string | null>(null);
  const [editGarageSaving, setEditGarageSaving] = useState(false);

  function load() {
    fetch(`/api/accounting/agents/${agentId}/sales`).then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        setAgentName(data.agent.name);
        setAgentAvatarUrl(data.agent.avatarUrl);
        setAgentGrade(data.agent.grade);
        setAgentRole(data.agent.role);
        setSales(data.sales);
        setIsAbsentToday(!!data.isAbsentToday);
      }
      setDenied(res.status === 403);
      setLoading(false);
    });
    fetch(`/api/accounting/agents/${agentId}/garage-sales`)
      .then((res) => (res.ok ? res.json() : []))
      .then(setGarages);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId]);

  const total = sales.reduce((s, x) => s + x.priceAmount, 0);

  function duplicateSale(sale: Sale) {
    setHouseNumber("");
    setClientName(sale.clientName);
    setClientPhone(sale.clientPhone ?? "");
    setPriceAmount(String(sale.priceAmount));
    setDate(todayInputValue());
    setEditingId(null);
    setAdding(true);
    setTimeout(() => document.getElementById("ajouter-une-vente-agent")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!houseNumber.trim() || !priceAmount || !clientName.trim() || !clientPhone.trim()) {
      setError("Numéro d'habitation, prix, client et téléphone sont requis.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/accounting/agents/${agentId}/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, houseNumber, priceAmount: Number(priceAmount), clientName, clientPhone }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Impossible d'enregistrer cette vente.");
      return;
    }
    setHouseNumber("");
    setPriceAmount("");
    setClientName("");
    setClientPhone("");
    setDate(todayInputValue());
    setAdding(false);
    load();
  }

  function startEdit(sale: Sale) {
    setEditingId(sale.id);
    setEditDate(sale.date.slice(0, 10));
    setEditHouseNumber(sale.houseNumber);
    setEditPriceAmount(String(sale.priceAmount));
    setEditClientName(sale.clientName);
    setEditClientPhone(sale.clientPhone ?? "");
    setEditError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError(null);
  }

  async function saveEdit(id: string) {
    setEditSaving(true);
    setEditError(null);
    const res = await fetch(`/api/accounting/sales/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: editDate,
        houseNumber: editHouseNumber,
        priceAmount: Number(editPriceAmount),
        clientName: editClientName,
        clientPhone: editClientPhone || undefined,
      }),
    });
    setEditSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setEditError(body?.error ?? "Impossible de modifier cette vente.");
      return;
    }
    setEditingId(null);
    load();
  }

  async function deleteSale(id: string) {
    if (!(await confirm("Supprimer cette vente ?", { danger: true }))) return;
    const res = await fetch(`/api/accounting/sales/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  function startEditGarage(g: GarageSale) {
    setEditingGarageId(g.id);
    setEditGarageType(g.type);
    setEditGarageName(g.name ?? "");
    setEditGarageHouseNumber(g.houseNumber);
    setEditGaragePriceAmount(String(g.priceAmount));
    setEditGarageLabel(isManualInvoice(g.type) ? manualInvoiceLabel(g.type) : "");
    setEditGarageDate(new Date(g.date).toISOString().slice(0, 10));
    setEditGarageError(null);
  }

  async function addInvoice() {
    setInvSaving(true);
    setInvError(null);
    const res = await fetch(`/api/accounting/agents/${agentId}/manual-invoices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: invLabel, date: invDate, priceAmount: Number(invPrice) }),
    }).catch(() => null);
    setInvSaving(false);
    if (!res?.ok) {
      const body = res ? await res.json().catch(() => null) : null;
      setInvError(body?.error ?? "Impossible d'ajouter la facture.");
      return;
    }
    setInvLabel("");
    setInvPrice("");
    setInvDate(todayInputValue());
    setShowInvoice(false);
    load();
  }

  async function addGarage(e: React.FormEvent) {
    e.preventDefault();
    if (!garHouseNumber.trim() || !garPrice) {
      setGarError("Numéro d'habitation et prix sont requis.");
      return;
    }
    setGarSaving(true);
    setGarError(null);
    const res = await fetch(`/api/accounting/agents/${agentId}/garage-sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: garType, name: garName, houseNumber: garHouseNumber, date: garDate, priceAmount: Number(garPrice) }),
    }).catch(() => null);
    setGarSaving(false);
    if (!res?.ok) {
      const body = res ? await res.json().catch(() => null) : null;
      setGarError(body?.error ?? "Impossible d'ajouter le garage.");
      return;
    }
    setGarName("");
    setGarHouseNumber("");
    setGarPrice("");
    setGarDate(todayInputValue());
    setShowGarage(false);
    load();
  }

  function cancelEditGarage() {
    setEditingGarageId(null);
    setEditGarageError(null);
  }

  async function saveEditGarage(id: string) {
    setEditGarageSaving(true);
    setEditGarageError(null);
    const res = await fetch(`/api/accounting/garage-sales/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: editGarageType,
        name: editGarageName || null,
        houseNumber: editGarageHouseNumber,
        priceAmount: Number(editGaragePriceAmount),
        label: editGarageLabel,
        date: editGarageDate || undefined,
      }),
    });
    setEditGarageSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setEditGarageError(body?.error ?? "Impossible de modifier ce garage.");
      return;
    }
    setEditingGarageId(null);
    load();
  }

  async function deleteGarage(id: string) {
    const g = garages.find((x) => x.id === id);
    if (!(await confirm(isManualInvoice(g?.type) ? "Supprimer cette facture manuelle ?" : "Supprimer ce garage ?", { danger: true }))) return;
    const res = await fetch(`/api/accounting/garage-sales/${id}`, { method: "DELETE" });
    if (res.ok) load();
  }

  if (denied) {
    return (
      <PageShell>
        <p className="text-sm text-[rgb(var(--muted))] text-center mt-10">Tu n&apos;as pas accès au détail de cette comptabilité.</p>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="flex justify-end mb-2">
        <PresenceIndicator />
      </div>
      <div className="flex flex-col items-center text-center mb-10">
        <span className="relative w-28 h-28 rounded-full bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))] flex items-center justify-center text-3xl font-medium overflow-hidden shrink-0 mb-4 ring-4 ring-[rgb(var(--brand-500)/0.25)] shadow-[0_0_40px_rgb(var(--brand-glow)/0.25)]">
          {agentAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agentAvatarUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            (agentName || "?")[0]
          )}
        </span>
        <h1 className="font-heading text-3xl flex items-center gap-2.5">
          {agentName || "Agent"}
          {isAbsentToday && (
            <span className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full bg-[rgb(var(--danger))] shrink-0"
                style={{ boxShadow: "0 0 8px 2px rgb(var(--danger))" }}
              />
              <span className="text-xs italic text-[rgb(var(--danger)/0.85)]">Absence</span>
            </span>
          )}
        </h1>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[rgb(var(--brand-400))] bg-[rgb(var(--brand-500)/0.12)] border border-[rgb(var(--brand-500)/0.25)] rounded-full px-3 py-1 mt-3">
          {agentGrade}
          {agentRole && agentRole !== "SUPER_ADMIN" && (
            <>
              <span className="w-1 h-1 rounded-full bg-[rgb(var(--brand-400))]" />
              {ROLE_LABELS[agentRole] ?? agentRole}
            </>
          )}
        </p>
        <p className="text-xs text-[rgb(var(--muted))] mt-3">
          {loading ? "Chargement…" : `${sales.length} vente(s) cette semaine — $${total.toLocaleString("fr-FR")}`}
        </p>
      </div>

      {canAjouter && (
        <div className="max-w-4xl mx-auto mb-5">
          {!adding ? (
            <button
              onClick={() => setAdding(true)}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all"
            >
              <Plus size={14} />
              Ajouter une vente pour cet agent
            </button>
          ) : (
            <form id="ajouter-une-vente-agent" onSubmit={handleAdd} noValidate className="card-hover glass-strong rounded-xl p-5 border border-transparent">
              {error && (
                <div className="rounded-lg bg-[rgb(var(--danger)/0.12)] text-[rgb(var(--danger))] text-xs px-3 py-2 mb-3">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-[rgb(var(--muted))] mb-1 block">N° d&apos;habitation *</label>
                  <input
                    required
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                    placeholder="-"
                  />
                </div>
                <div>
                  <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Prix ($) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                    placeholder="-"
                  />
                </div>
                <div>
                  <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Identité du client *</label>
                  <ClientNameInput
                    required
                    value={clientName}
                    onChange={setClientName}
                    onSelect={(s) => {
                      setClientName(s.clientName);
                      if (s.clientPhone) setClientPhone(s.clientPhone);
                    }}
                    className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                    placeholder="Nom Prénom"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Téléphone du client *</label>
                  <input
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                    placeholder="-"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all disabled:opacity-60"
                >
                  <Plus size={15} />
                  {saving ? "Enregistrement…" : "Ajouter la vente"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    setError(null);
                  }}
                  className="text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                >
                  Annuler
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="card-hover glass-strong rounded-xl overflow-hidden max-w-4xl mx-auto border border-transparent">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-[rgb(var(--muted))] border-b border-white/[0.08]">
              <th className="px-4 py-3 font-normal">Date</th>
              <th className="px-4 py-3 font-normal">Habitation</th>
              <th className="px-4 py-3 font-normal">Client</th>
              <th className="px-4 py-3 font-normal">Téléphone</th>
              <th className="px-4 py-3 font-normal text-right">Prix</th>
              {showActionsColumn && <th className="px-4 py-3 font-normal text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {!loading && sales.length === 0 && (
              <tr>
                <td colSpan={showActionsColumn ? 6 : 5} className="px-4 py-6 text-center text-[rgb(var(--muted))] text-sm">
                  Aucune vente cette semaine.
                </td>
              </tr>
            )}
            {sales.map((s) =>
              editingId === s.id ? (
                <tr key={s.id} className="border-b border-white/[0.04] last:border-0 bg-white/[0.03]">
                  <td colSpan={showActionsColumn ? 6 : 5} className="px-4 py-3">
                    {editError && (
                      <div className="rounded-lg bg-[rgb(var(--danger)/0.12)] text-[rgb(var(--danger))] text-xs px-3 py-2 mb-3">
                        {editError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Date</label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[rgb(var(--muted))] mb-1 block">N° d&apos;habitation</label>
                        <input
                          value={editHouseNumber}
                          onChange={(e) => setEditHouseNumber(e.target.value)}
                          className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Prix ($)</label>
                        <input
                          type="number"
                          min="0"
                          value={editPriceAmount}
                          onChange={(e) => setEditPriceAmount(e.target.value)}
                          className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Identité du client</label>
                        <input
                          value={editClientName}
                          onChange={(e) => setEditClientName(e.target.value)}
                          className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs text-[rgb(var(--muted))] mb-1 block">Téléphone (facultatif)</label>
                        <input
                          value={editClientPhone}
                          onChange={(e) => setEditClientPhone(e.target.value)}
                          className="glass rounded-lg px-3 py-2 text-sm w-full outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => saveEdit(s.id)}
                        disabled={editSaving}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all disabled:opacity-60"
                      >
                        <Check size={13} />
                        {editSaving ? "Enregistrement…" : "Enregistrer"}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                      >
                        <X size={13} />
                        Annuler
                      </button>
                      <button
                        onClick={() => deleteSale(s.id)}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--danger))] hover:bg-[rgb(var(--danger)/0.1)] ml-auto"
                      >
                        <Trash2 size={13} />
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={s.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] group">
                  <td className="px-4 py-2.5">{new Date(s.date).toLocaleDateString("fr-FR")}</td>
                  <td className="px-4 py-2.5">#{s.houseNumber}</td>
                  <td className="px-4 py-2.5">{s.clientName}</td>
                  <td className="px-4 py-2.5 text-[rgb(var(--muted))]">{s.clientPhone ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-[rgb(var(--brand-400))]">
                    ${s.priceAmount.toLocaleString("fr-FR")}
                  </td>
                  {showActionsColumn && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {canTransferer && (
                          <ReassignSaleButton saleId={s.id} currentAgentId={s.agentId} onReassigned={load} />
                        )}
                        {canAjouter && (
                          <Tooltip label="Dupliquer (même client, même prix)">
                            <button
                              onClick={() => duplicateSale(s)}
                              className="text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] p-1.5"
                            >
                              <Copy size={13} />
                            </button>
                          </Tooltip>
                        )}
                        {canModifier && (
                          <>
                            <Tooltip label="Modifier">
                              <button
                                onClick={() => startEdit(s)}
                                className="text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] p-1.5"
                              >
                                <Pencil size={13} />
                              </button>
                            </Tooltip>
                            <Tooltip label="Supprimer">
                              <button
                                onClick={() => deleteSale(s.id)}
                                className="text-[rgb(var(--muted))] hover:text-[rgb(var(--danger))] p-1.5"
                              >
                                <Trash2 size={13} />
                              </button>
                            </Tooltip>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>

      {(garages.length > 0 || isAdmin || canAjouter) && (
        <div className="card-hover glass-strong rounded-xl overflow-hidden max-w-4xl mx-auto mt-5 border border-transparent">
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.08]">
            <p className="text-xs text-[rgb(var(--muted))]">Garages et factures manuelles — ne compte pas comme une vente</p>
            <div className="flex items-center gap-1">
            {canAjouter && !showGarage && (
              <button
                onClick={() => setShowGarage(true)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[rgb(var(--brand-400))] hover:bg-[rgb(var(--brand-500)/0.12)]"
              >
                <Plus size={13} />
                Ajouter un garage
              </button>
            )}
            {isAdmin && !showInvoice && (
              <button
                onClick={() => setShowInvoice(true)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[rgb(var(--brand-400))] hover:bg-[rgb(var(--brand-500)/0.12)]"
              >
                <Receipt size={13} />
                Facture manuelle
              </button>
            )}
            </div>
          </div>
          {canAjouter && showGarage && (
            <form onSubmit={addGarage} noValidate className="px-4 py-3 border-b border-white/[0.08] bg-white/[0.02]">
              {garError && (
                <div className="rounded-lg bg-[rgb(var(--danger)/0.12)] text-[rgb(var(--danger))] text-xs px-3 py-2 mb-3">{garError}</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <GradeSelect value={garType} grades={[...GARAGE_TYPES]} onChange={setGarType} />
                <input
                  value={garName}
                  onChange={(e) => setGarName(e.target.value)}
                  placeholder="Nom (facultatif)"
                  className="glass rounded-lg px-2.5 py-1.5 text-sm outline-none"
                />
                <input
                  value={garHouseNumber}
                  onChange={(e) => setGarHouseNumber(e.target.value)}
                  placeholder="N° d'habitation"
                  className="glass rounded-lg px-2 py-1.5 text-sm w-32 outline-none"
                />
                <input
                  type="date"
                  value={garDate}
                  onChange={(e) => setGarDate(e.target.value)}
                  className="glass rounded-lg px-2 py-1.5 text-sm outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={garPrice}
                  onChange={(e) => setGarPrice(e.target.value)}
                  placeholder="Prix ($)"
                  className="glass rounded-lg px-2 py-1.5 text-sm w-32 outline-none"
                />
                <button
                  type="submit"
                  disabled={garSaving}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all disabled:opacity-60"
                >
                  <Check size={13} />
                  {garSaving ? "Ajout…" : "Ajouter"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGarage(false);
                    setGarError(null);
                  }}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                >
                  <X size={13} />
                  Annuler
                </button>
              </div>
            </form>
          )}
          {isAdmin && showInvoice && (
            <div className="px-4 py-3 border-b border-white/[0.08] bg-white/[0.02]">
              {invError && (
                <div className="rounded-lg bg-[rgb(var(--danger)/0.12)] text-[rgb(var(--danger))] text-xs px-3 py-2 mb-3">{invError}</div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={invLabel}
                  onChange={(e) => setInvLabel(e.target.value)}
                  placeholder="Intitulé (ex. Enchères villa Vinewood)"
                  className="glass rounded-lg px-2.5 py-1.5 text-sm outline-none flex-1 min-w-[220px]"
                  maxLength={80}
                />
                <input
                  type="date"
                  value={invDate}
                  onChange={(e) => setInvDate(e.target.value)}
                  className="glass rounded-lg px-2 py-1.5 text-sm outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={invPrice}
                  onChange={(e) => setInvPrice(e.target.value)}
                  placeholder="Prix"
                  className="glass rounded-lg px-2 py-1.5 text-sm w-32 outline-none"
                />
                <button
                  onClick={addInvoice}
                  disabled={invSaving}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all disabled:opacity-60"
                >
                  <Check size={13} />
                  {invSaving ? "Ajout…" : "Ajouter"}
                </button>
                <button
                  onClick={() => {
                    setShowInvoice(false);
                    setInvError(null);
                  }}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                >
                  <X size={13} />
                  Annuler
                </button>
              </div>
              <p className="text-[11px] text-[rgb(var(--muted))] mt-2">
                Comptée comme un garage : dans le chiffre d&apos;affaires de l&apos;employé, 100 % du bénéfice pour l&apos;entreprise.
              </p>
            </div>
          )}
          {garages.length === 0 ? (
            <p className="px-4 py-4 text-center text-xs text-[rgb(var(--muted))]">Aucun garage ni facture manuelle cette semaine.</p>
          ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[rgb(var(--muted))] border-b border-white/[0.08]">
                <th className="px-4 py-2 font-normal">Date</th>
                <th className="px-4 py-2 font-normal">Type</th>
                <th className="px-4 py-2 font-normal">Nom</th>
                <th className="px-4 py-2 font-normal">Habitation</th>
                <th className="px-4 py-2 font-normal text-right">Prix</th>
                {canModifier && <th className="px-4 py-2 font-normal text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {garages.map((g) =>
                editingGarageId === g.id ? (
                  <tr key={g.id} className="border-b border-white/[0.04] last:border-0 bg-white/[0.03]">
                    <td colSpan={canModifier ? 6 : 5} className="px-4 py-3">
                      {editGarageError && (
                        <div className="rounded-lg bg-[rgb(var(--danger)/0.12)] text-[rgb(var(--danger))] text-xs px-3 py-2 mb-3">
                          {editGarageError}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        {isManualInvoice(g.type) ? (
                          <>
                            <input
                              value={editGarageLabel}
                              onChange={(e) => setEditGarageLabel(e.target.value)}
                              placeholder="Intitulé"
                              className="glass rounded-lg px-2 py-1.5 text-sm outline-none flex-1 min-w-[200px]"
                              maxLength={80}
                            />
                            <input
                              type="date"
                              value={editGarageDate}
                              onChange={(e) => setEditGarageDate(e.target.value)}
                              className="glass rounded-lg px-2 py-1.5 text-sm outline-none"
                            />
                          </>
                        ) : (
                          <>
                            <GradeSelect value={editGarageType} grades={[...GARAGE_TYPES]} onChange={setEditGarageType} />
                            <input
                              value={editGarageName}
                              onChange={(e) => setEditGarageName(e.target.value)}
                              placeholder="Nom (facultatif)"
                              className="glass rounded-lg px-2 py-1.5 text-sm outline-none"
                            />
                            <input
                              value={editGarageHouseNumber}
                              onChange={(e) => setEditGarageHouseNumber(e.target.value)}
                              placeholder="N° d'habitation"
                              className="glass rounded-lg px-2 py-1.5 text-sm w-28 outline-none"
                            />
                          </>
                        )}
                        <input
                          type="number"
                          min="0"
                          value={editGaragePriceAmount}
                          onChange={(e) => setEditGaragePriceAmount(e.target.value)}
                          placeholder="Prix"
                          className="glass rounded-lg px-2 py-1.5 text-sm w-28 outline-none"
                        />
                        <button
                          onClick={() => saveEditGarage(g.id)}
                          disabled={editGarageSaving}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[rgb(var(--brand-500))] to-[rgb(var(--brand-600))] hover:brightness-110 transition-all disabled:opacity-60"
                        >
                          <Check size={13} />
                          {editGarageSaving ? "Enregistrement…" : "Enregistrer"}
                        </button>
                        <button
                          onClick={cancelEditGarage}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                        >
                          <X size={13} />
                          Annuler
                        </button>
                        <button
                          onClick={() => deleteGarage(g.id)}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[rgb(var(--danger))] hover:bg-[rgb(var(--danger)/0.1)] ml-auto"
                        >
                          <Trash2 size={13} />
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={g.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.03] group">
                    <td className="px-4 py-2">{new Date(g.date).toLocaleDateString("fr-FR")}</td>
                    <td className="px-4 py-2">{garageDisplayType(g.type)}</td>
                    <td className="px-4 py-2">{g.name || "—"}</td>
                    <td className="px-4 py-2">{garageDisplayHouse(g.houseNumber)}</td>
                    <td className="px-4 py-2 text-right font-medium text-[rgb(var(--brand-400))]">
                      ${g.priceAmount.toLocaleString("fr-FR")}
                    </td>
                    {canModifier && (
                      <td className="px-4 py-2 text-right">
                        {(!isManualInvoice(g.type) || isAdmin) && (
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Tooltip label="Modifier">
                            <button
                              onClick={() => startEditGarage(g)}
                              className="text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] p-1.5"
                            >
                              <Pencil size={13} />
                            </button>
                          </Tooltip>
                          <Tooltip label="Supprimer">
                            <button
                              onClick={() => deleteGarage(g.id)}
                              className="text-[rgb(var(--muted))] hover:text-[rgb(var(--danger))] p-1.5"
                            >
                              <Trash2 size={13} />
                            </button>
                          </Tooltip>
                        </div>
                        )}
                      </td>
                    )}
                  </tr>
                )
              )}
            </tbody>
          </table>
          )}
        </div>
      )}
    </PageShell>
  );
}
