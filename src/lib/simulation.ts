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
