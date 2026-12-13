import bcrypt from "bcryptjs";
import { realPrisma, simulationPrisma } from "@/lib/prisma";

// Comptes « simulation » (managers légaux) : ils ne sont enregistrés QUE dans
// la vraie base, dans un réglage que seul le Patron peut gérer. À la
// connexion, le compte est recréé si besoin dans la base de simulation, avec
// un rôle admin — mais là-bas seulement. Comme ça, même après une remise à
// zéro de la simulation, les accès restent.

export const SIM_ACCOUNTS_KEY = "simulation:comptes";

export type SimAccount = {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  createdAt: string;
  grade?: string; // grade dans la simulation (Patron par défaut)
};

export function simulationEnabled() {
  return !!process.env.DATABASE_URL_SIMULATION;
}

export async function readSimAccounts(): Promise<SimAccount[]> {
  const row = await realPrisma.appSetting.findUnique({ where: { key: SIM_ACCOUNTS_KEY } });
  try {
    const list = row ? (JSON.parse(row.value) as SimAccount[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function writeSimAccounts(list: SimAccount[]) {
  const value = JSON.stringify(list);
  await realPrisma.appSetting.upsert({
    where: { key: SIM_ACCOUNTS_KEY },
    update: { value },
    create: { key: SIM_ACCOUNTS_KEY, value },
  });
}

/**
 * Vérifie un identifiant / mot de passe de simulation. Si c'est bon, s'assure
 * que le compte existe dans la base de simulation (admin) et le renvoie.
 */
export async function authorizeSimulation(login: string, password: string) {
  const sim = simulationPrisma();
  if (!sim) return null;
  const acc = (await readSimAccounts()).find((a) => a.login === login);
  if (!acc) return null;
  if (!(await bcrypt.compare(password, acc.passwordHash))) return null;

  // Identifiant unique dans la copie, pour ne jamais tomber sur un vrai agent.
  const loginHandle = `simulation-${acc.id}`;
  const data = {
    firstName: acc.firstName,
    lastName: acc.lastName,
    role: "ADMIN",
    // Grade choisi par le Patron (Patron par défaut) : il peut saisir des
    // ventes et elles apparaissent en compta. Dans la copie seulement.
    grade: acc.grade && acc.grade !== "Staff" ? acc.grade : "Patron",
    active: true,
    mustChangePassword: false,
    // Mode éditeur désactivé à chaque connexion : il l'active lui-même s'il veut modifier.
    editorMode: false,
    passwordHash: acc.passwordHash,
  };
  const agent = await sim.agent.upsert({
    where: { loginHandle },
    update: data,
    create: { ...data, loginHandle },
  });
  return agent;
}

/**
 * Efface, dans la COPIE seulement, tout ce qu'un compte simulation a saisi à
 * son nom (ventes, garages, primes, absences, sanctions…). Avec `removeAccount`,
 * le compte lui-même est aussi supprimé de la copie.
 */
export async function clearSimulationAgent(accountId: string, removeAccount = false) {
  const sim = simulationPrisma();
  if (!sim) return 0;
  const agent = await sim.agent.findUnique({ where: { loginHandle: `simulation-${accountId}` }, select: { id: true } });
  if (!agent) return 0;
  const agentId = agent.id;
  const [sales, , garages] = await sim.$transaction([
    sim.sale.deleteMany({ where: { agentId } }),
    sim.deletedSale.deleteMany({ where: { agentId } }),
    sim.garageSale.deleteMany({ where: { agentId } }),
    sim.agentWeekBonus.deleteMany({ where: { agentId } }),
    sim.absence.deleteMany({ where: { agentId } }),
    sim.sanction.deleteMany({ where: { agentId } }),
  ]);
  if (removeAccount) {
    await sim.agent.delete({ where: { id: agentId } }).catch(() =>
      sim.agent.update({ where: { id: agentId }, data: { active: false } })
    );
  }
  return sales.count + garages.count;
}

// ─── Remise à zéro complète (via l'API Neon) ──────────────────────────────
// La branche « simulation » est recopiée depuis la vraie base : tous les tests
// disparaissent. Les accès simulation (gardés dans la vraie base) restent.
const NEON_API = "https://console.neon.tech/api/v2";

export function neonResetAvailable() {
  return !!process.env.NEON_API_KEY;
}

export async function resetSimulationFromProduction(): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = process.env.NEON_API_KEY;
  const project = process.env.NEON_PROJECT_ID || "still-base-59406807";
  const branch = process.env.NEON_SIM_BRANCH_ID || "br-raspy-violet-b85kb9tw";
  if (!key) return { ok: false, error: "Clé Neon manquante (NEON_API_KEY)." };
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" };

  const info = await fetch(`${NEON_API}/projects/${project}/branches/${branch}`, { headers, cache: "no-store" });
  if (!info.ok) return { ok: false, error: `Neon : branche introuvable (${info.status}).` };
  const data = (await info.json()) as { branch?: { name?: string; parent_id?: string; default?: boolean } };
  // Sécurité : on ne remet à zéro QUE la branche « simulation », jamais la vraie.
  if (data.branch?.name !== "simulation" || data.branch?.default || !data.branch?.parent_id)
    return { ok: false, error: "Sécurité : la branche visée n'est pas la branche « simulation »." };

  const res = await fetch(`${NEON_API}/projects/${project}/branches/${branch}/restore`, {
    method: "POST",
    headers,
    body: JSON.stringify({ source_branch_id: data.branch.parent_id }),
    cache: "no-store",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    return { ok: false, error: `Neon a refusé la remise à zéro (${res.status}). ${t.slice(0, 160)}` };
  }
  return { ok: true };
}
