import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { authOptions } from "@/lib/auth";
import { realPrisma, simulationPrisma } from "@/lib/prisma";
import { readSimAccounts, writeSimAccounts, simulationEnabled } from "@/lib/simulation";

// Gestion des accès « simulation » : réservé au Patron, depuis le VRAI site
// (jamais depuis une session de simulation).
async function guard() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; sim?: boolean } | undefined;
  if (!user?.id || user.sim) return null;
  const me = await realPrisma.agent.findUnique({ where: { id: user.id }, select: { grade: true } });
  return me?.grade === "Patron" ? user.id : null;
}

export async function GET() {
  if (!(await guard())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const list = await readSimAccounts();
  return NextResponse.json({
    enabled: simulationEnabled(),
    accounts: list.map(({ passwordHash: _h, ...a }) => a),
  });
}

export async function POST(req: NextRequest) {
  if (!(await guard())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const firstName = String(body?.firstName ?? "").trim().slice(0, 40);
  const lastName = String(body?.lastName ?? "").trim().slice(0, 40);
  const login = String(body?.login ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const grade = String(body?.grade ?? "Patron").trim().slice(0, 40) || "Patron";
  if (!firstName || !login || password.length < 6)
    return NextResponse.json({ error: "Prénom, identifiant et mot de passe (6 caractères min.) obligatoires." }, { status: 400 });
  if (!/^[a-z0-9._-]{3,30}$/.test(login))
    return NextResponse.json({ error: "Identifiant : 3 à 30 caractères (lettres, chiffres, . _ -)." }, { status: 400 });

  // Un identifiant déjà pris par un vrai agent ne marcherait jamais en simulation.
  const taken = await realPrisma.agent.findUnique({ where: { loginHandle: login }, select: { id: true } });
  const list = await readSimAccounts();
  if (taken || list.some((a) => a.login === login))
    return NextResponse.json({ error: "Cet identifiant est déjà utilisé." }, { status: 409 });

  list.push({
    id: randomUUID().slice(0, 8),
    login,
    firstName,
    lastName,
    passwordHash: await bcrypt.hash(password, 10),
    createdAt: new Date().toISOString(),
    grade,
  });
  await writeSimAccounts(list);
  return NextResponse.json({ ok: true });
}

// Changer le grade d'un accès (pris en compte à sa prochaine connexion).
export async function PATCH(req: NextRequest) {
  if (!(await guard())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const grade = String(body?.grade ?? "").trim().slice(0, 40);
  if (!id || !grade) return NextResponse.json({ error: "Grade manquant" }, { status: 400 });
  const list = await readSimAccounts();
  const acc = list.find((a) => a.id === id);
  if (!acc) return NextResponse.json({ error: "Accès introuvable" }, { status: 404 });
  acc.grade = grade;
  await writeSimAccounts(list);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await guard())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const id = req.nextUrl.searchParams.get("id");
  const list = await readSimAccounts();
  await writeSimAccounts(list.filter((a) => a.id !== id));
  // Dans la COPIE seulement : on efface aussi le compte et tout ce qu'il a
  // saisi à son nom (ventes, garages, primes, absences, sanctions…).
  if (id) await cleanSimulationAgent(`simulation-${id}`).catch(() => {});
  return NextResponse.json({ ok: true });
}

async function cleanSimulationAgent(loginHandle: string) {
  const sim = simulationPrisma();
  if (!sim) return;
  const agent = await sim.agent.findUnique({ where: { loginHandle }, select: { id: true } });
  if (!agent) return;
  const agentId = agent.id;
  await sim.$transaction([
    sim.sale.deleteMany({ where: { agentId } }),
    sim.deletedSale.deleteMany({ where: { agentId } }),
    sim.garageSale.deleteMany({ where: { agentId } }),
    sim.agentWeekBonus.deleteMany({ where: { agentId } }),
    sim.absence.deleteMany({ where: { agentId } }),
    sim.sanction.deleteMany({ where: { agentId } }),
  ]);
  await sim.agent.delete({ where: { id: agentId } }).catch(() =>
    sim.agent.update({ where: { id: agentId }, data: { active: false } })
  );
}
