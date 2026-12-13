"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FlaskConical, Trash2, UserPlus, Copy, Eraser, RotateCcw } from "lucide-react";
import { PageShell, PageHeader } from "@/components/PageShell";
import GradeSelect from "@/components/GradeSelect";
import { useDialog } from "@/components/DialogProvider";
import { useToast } from "@/components/ToastProvider";

type Account = { id: string; login: string; firstName: string; lastName: string; createdAt: string; grade?: string };

const INPUT = "glass rounded-lg px-3 py-2 text-sm w-full outline-none border border-transparent focus:border-[rgb(var(--brand-500)/0.5)]";

export default function SimulationPage() {
  const { confirm } = useDialog();
  const toast = useToast();
  const [state, setState] = useState<"loading" | "forbidden" | "ok">("loading");
  const [enabled, setEnabled] = useState(false);
  const [canResetAll, setCanResetAll] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [form, setForm] = useState({ firstName: "", lastName: "", login: "", password: "", grade: "Patron" });
  const [grades, setGrades] = useState<string[]>(["Patron"]);
  const [saving, setSaving] = useState(false);

  function load() {
    fetch("/api/simulation/accounts").then(async (r) => {
      if (!r.ok) return setState("forbidden");
      const d = (await r.json()) as { enabled: boolean; canResetAll?: boolean; accounts: Account[] };
      setEnabled(d.enabled);
      setCanResetAll(!!d.canResetAll);
      setAccounts(d.accounts);
      setState("ok");
    });
  }
  useEffect(load, []);
  useEffect(() => {
    fetch("/api/commission-rules")
      .then((r) => (r.ok ? r.json() : []))
      .then((rules: { grade: string }[]) => {
        const g = rules.map((r) => r.grade).filter((x) => x !== "Staff");
        if (g.length) setGrades(g);
      })
      .catch(() => {});
  }, []);

  async function changeGrade(a: Account, grade: string) {
    const res = await fetch("/api/simulation/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, grade }),
    }).catch(() => null);
    if (!res?.ok) return toast("Changement impossible.", "error");
    toast(`Grade de ${a.firstName} : ${grade} (à sa prochaine connexion).`);
    load();
  }

  function randomPassword() {
    const c = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const a = new Uint32Array(10);
    crypto.getRandomValues(a);
    setForm((f) => ({ ...f, password: Array.from(a, (n) => c[n % c.length]).join("") }));
  }

  async function create() {
    setSaving(true);
    const res = await fetch("/api/simulation/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    setSaving(false);
    const d = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) return toast((d as { error?: string }).error ?? "Création impossible.", "error");
    const text = `Accès simulation Arcadius\nSite : ${location.origin}/login\nIdentifiant : ${form.login.trim().toLowerCase()}\nMot de passe : ${form.password}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    toast("Accès créé — identifiants copiés, transmets-les au manager.");
    setForm({ firstName: "", lastName: "", login: "", password: "", grade: form.grade });
    load();
  }

  async function reset(scope: "all" | "account", a?: Account) {
    const ok = await confirm(
      scope === "all"
        ? "Remettre TOUTE la simulation à zéro ? Elle redevient une copie exacte de ton vrai site d'aujourd'hui : tous les tests de tout le monde sont effacés. Les accès restent. (Ton vrai site n'est pas touché.)"
        : `Effacer tous les tests de ${a?.firstName} ${a?.lastName} (ventes, garages, primes, absences, sanctions à son nom) ? Son accès reste.`,
      { danger: true, confirmLabel: scope === "all" ? "Tout remettre à zéro" : "Effacer ses tests" }
    );
    if (!ok) return;
    setResetting(scope === "all" ? "all" : a!.id);
    const res = await fetch("/api/simulation/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scope === "all" ? { scope } : { scope, id: a!.id }),
    }).catch(() => null);
    setResetting(null);
    const d = res ? ((await res.json().catch(() => ({}))) as { error?: string; count?: number }) : {};
    if (!res?.ok) return toast(d.error ?? "Remise à zéro impossible.", "error");
    toast(
      scope === "all"
        ? "Simulation remise à zéro — c'est de nouveau une copie du vrai site."
        : `Tests effacés (${d.count ?? 0} vente${(d.count ?? 0) > 1 ? "s" : ""}/garage${(d.count ?? 0) > 1 ? "s" : ""}).`
    );
  }

  async function remove(a: Account) {
    if (!(await confirm(`Retirer l'accès simulation de ${a.firstName} ${a.lastName} (${a.login}) ?`, { danger: true, confirmLabel: "Retirer" }))) return;
    await fetch(`/api/simulation/accounts?id=${encodeURIComponent(a.id)}`, { method: "DELETE" });
    toast("Accès retiré.");
    load();
  }

  return (
    <PageShell>
      <Link href="/administration" className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] mb-3">
        <ArrowLeft size={13} />
        Administration
      </Link>
      <PageHeader
        title="Accès simulation"
        subtitle="Des accès pour les managers légaux : ils voient le site comme un admin et peuvent tout tester, sur une copie — ton vrai site n'est jamais touché"
      />

      {state === "loading" && <p className="text-sm text-[rgb(var(--muted))]">Chargement…</p>}
      {state === "forbidden" && <p className="text-sm text-[rgb(var(--muted))]">Page réservée au Patron.</p>}

      {state === "ok" && (
        <div className="max-w-3xl flex flex-col gap-5">
          {!enabled && (
            <div className="rounded-xl p-4 border border-amber-400/40 bg-amber-400/10 text-sm">
              <p className="font-medium text-amber-300 flex items-center gap-2 mb-1">
                <FlaskConical size={15} /> La simulation n&apos;est pas encore branchée
              </p>
              <p className="text-[rgb(var(--muted))]">
                Il manque la copie de la base (variable <code>DATABASE_URL_SIMULATION</code> sur Vercel). Tant qu&apos;elle n&apos;est pas
                ajoutée, les accès créés ici ne peuvent pas se connecter.
              </p>
            </div>
          )}

          <div className="card-hover glass-strong rounded-xl p-5">
            <p className="text-sm font-medium mb-3 flex items-center gap-2">
              <UserPlus size={15} /> Nouvel accès
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className={INPUT} placeholder="Prénom" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <input className={INPUT} placeholder="Nom" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              <input className={INPUT} placeholder="Identifiant (ex. manager.dupont)" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} />
              <div className="flex gap-2">
                <input className={INPUT} placeholder="Mot de passe" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button onClick={randomPassword} className="shrink-0 text-xs rounded-lg px-3 glass" title="Générer un mot de passe">
                  Générer
                </button>
              </div>
              <div className="sm:col-span-2 flex items-center gap-3">
                <span className="text-sm text-[rgb(var(--muted))] shrink-0">Grade dans la simulation</span>
                <div className="flex-1">
                  <GradeSelect value={form.grade} grades={grades} onChange={(g) => setForm({ ...form, grade: g })} />
                </div>
              </div>
            </div>
            <div className="flex justify-end mt-3">
              <button
                onClick={create}
                disabled={saving}
                className="inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2 bg-[rgb(var(--brand-500))] text-white disabled:opacity-50"
              >
                <Copy size={14} /> {saving ? "Création…" : "Créer et copier les identifiants"}
              </button>
            </div>
          </div>

          <div className="card-hover glass-strong rounded-xl p-5 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px]">
              <p className="text-sm font-medium flex items-center gap-2">
                <RotateCcw size={15} /> Remettre toute la simulation à zéro
              </p>
              <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
                {canResetAll
                  ? "Efface les tests de tout le monde et recopie ton vrai site d'aujourd'hui. Les accès restent."
                  : "Pas encore branché : il faut ajouter la clé NEON_API_KEY sur Vercel. En attendant, utilise « Reset from parent » sur Neon."}
              </p>
            </div>
            <button
              onClick={() => reset("all")}
              disabled={!canResetAll || resetting === "all"}
              className="inline-flex items-center gap-2 text-sm rounded-xl px-4 py-2 border border-[rgb(var(--danger)/0.5)] text-[rgb(var(--danger))] hover:bg-[rgb(var(--danger)/0.1)] disabled:opacity-40"
            >
              <RotateCcw size={14} /> {resetting === "all" ? "Remise à zéro…" : "Tout remettre à zéro"}
            </button>
          </div>

          <div className="card-hover glass-strong rounded-xl overflow-hidden">
            <p className="px-5 pt-4 pb-2 text-xs uppercase tracking-wide text-[rgb(var(--muted))]">Accès en cours</p>
            {accounts.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-[rgb(var(--muted))]">Aucun accès pour l&apos;instant.</p>
            ) : (
              accounts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-5 py-3 border-t border-white/[0.05]">
                  <FlaskConical size={15} className="text-amber-300 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                      {a.firstName} {a.lastName}
                    </p>
                    <p className="text-xs text-[rgb(var(--muted))]">
                      Identifiant : {a.login} · créé le {new Date(a.createdAt).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <div className="w-44 shrink-0">
                    <GradeSelect value={a.grade || "Patron"} grades={grades} onChange={(g) => changeGrade(a, g)} />
                  </div>
                  <button
                    onClick={() => reset("account", a)}
                    disabled={resetting === a.id}
                    className="p-2 rounded-lg text-[rgb(var(--muted))] hover:text-amber-300 hover:bg-white/[0.05] disabled:opacity-40"
                    aria-label="Effacer ses tests"
                    title="Effacer ses tests (ventes, garages…) — l'accès reste"
                  >
                    <Eraser size={14} />
                  </button>
                  <button onClick={() => remove(a)} className="p-2 rounded-lg text-[rgb(var(--muted))] hover:text-[rgb(var(--danger))] hover:bg-white/[0.05]" aria-label="Retirer l'accès">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl p-4 border border-dashed border-white/10 text-sm text-[rgb(var(--muted))] flex flex-col gap-1.5">
            <p className="text-[rgb(var(--foreground))] font-medium">Comment ça marche</p>
            <p>• Le manager se connecte sur la page de connexion habituelle avec ses identifiants.</p>
            <p>• Il voit tout le site comme un admin, avec un bandeau jaune « Mode simulation » en bas.</p>
            <p>• Tout ce qu&apos;il ajoute, modifie ou supprime va dans la copie : ton vrai site ne change jamais.</p>
            <p>• La gomme sur un accès efface ses tests à lui. « Tout remettre à zéro » efface tout et recopie le vrai site. Les accès restent dans les deux cas.</p>
            <p>• Un changement de grade compte à la prochaine connexion du manager.</p>
            <p>• Retirer un accès le coupe tout de suite (en moins d&apos;une minute), même s&apos;il est connecté.</p>
          </div>
        </div>
      )}
    </PageShell>
  );
}
