import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasServerPermission } from "@/lib/permissions-server";

const PAGE_SIZE = 50;

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!session?.user || !(await hasServerPermission(user?.id, user?.role, "journal")))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const page = Math.max(0, Number(req.nextUrl.searchParams.get("page")) || 0);
  const action = req.nextUrl.searchParams.get("action");
  const entityType = req.nextUrl.searchParams.get("entityType");
  const actor = req.nextUrl.searchParams.get("actor")?.trim();
  const actorId = req.nextUrl.searchParams.get("actorId");

  // Recherche dans le texte de l'action (client, n° d'habitation, montant…).
  const q = req.nextUrl.searchParams.get("q")?.trim();
  // Période : bornes envoyées par la page (minuit à l'heure de l'agent).
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  // Export : toutes les lignes filtrées d'un coup (limité à 5000).
  const all = req.nextUrl.searchParams.get("all") === "1";

  const where: Record<string, unknown> = {};
  if (action) where.action = action;
  if (entityType) where.entityType = entityType;
  if (actor) where.actorName = { contains: actor, mode: "insensitive" };
  if (actorId) where.actorId = actorId;
  if (q) where.summary = { contains: q, mode: "insensitive" };
  const range: Record<string, Date> = {};
  if (from && !Number.isNaN(Date.parse(from))) range.gte = new Date(from);
  if (to && !Number.isNaN(Date.parse(to))) range.lt = new Date(to);
  if (Object.keys(range).length) where.createdAt = range;

  const [logs, total, entityTypes, actors] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...(all ? { take: 5000 } : { skip: page * PAGE_SIZE, take: PAGE_SIZE }),
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true } }),
    // Liste des agents (pour le filtre « Agent » et les photos).
    prisma.agent.findMany({
      select: { id: true, firstName: true, lastName: true, avatarUrl: true, active: true },
      orderBy: [{ order: "asc" }, { firstName: "asc" }],
    }),
  ]);

  return NextResponse.json({
    logs,
    total,
    page,
    pageSize: PAGE_SIZE,
    entityTypes: entityTypes.map((e) => e.entityType).sort(),
    agents: actors.map((a) => ({ id: a.id, name: `${a.firstName} ${a.lastName}`, avatarUrl: a.avatarUrl, active: a.active })),
  });
}

// Vider le journal est plus sensible qu'une simple action d'admin
// (irréversible, efface tout l'historique) — réservé au grade "Patron"
// uniquement, pas à tous les admins/co-patrons.
export async function DELETE() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const agent = await prisma.agent.findUnique({ where: { id: userId }, select: { grade: true } });
  if (agent?.grade !== "Patron") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  await prisma.auditLog.deleteMany({});
  return NextResponse.json({ ok: true });
}
