import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasServerPermission } from "@/lib/permissions-server";
import { logActivity } from "@/lib/audit-log";

const PAGE_SIZE = 50;
// Date d'archivage : tout ce qui est avant passe dans l'onglet « Archives »
// du journal (rien n'est effacé, aucune migration de base nécessaire).
const ARCHIVE_KEY = "journal-archive-avant";

async function archiveCutoff(): Promise<Date | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: ARCHIVE_KEY } });
  const t = row ? Date.parse(row.value) : NaN;
  return Number.isNaN(t) ? null : new Date(t);
}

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
  // Onglet « Archives » : seulement les actions d'avant la date d'archivage.
  const archives = req.nextUrl.searchParams.get("archives") === "1";
  const cutoff = await archiveCutoff();

  const where: Record<string, unknown> = {};
  if (action) where.action = action;
  if (entityType) where.entityType = entityType;
  if (actor) where.actorName = { contains: actor, mode: "insensitive" };
  if (actorId) where.actorId = actorId;
  if (q) where.summary = { contains: q, mode: "insensitive" };
  const range: Record<string, Date> = {};
  if (from && !Number.isNaN(Date.parse(from))) range.gte = new Date(from);
  if (to && !Number.isNaN(Date.parse(to))) range.lt = new Date(to);
  if (archives) {
    // Pas encore d'archives → liste vide.
    const c = cutoff ?? new Date(0);
    if (!range.lt || range.lt > c) range.lt = c;
  } else if (cutoff && (!range.gte || range.gte < cutoff)) {
    range.gte = cutoff;
  }
  if (Object.keys(range).length) where.createdAt = range;

  const [logs, total, entityTypes, actors, archivedCount] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: all ? 0 : page * PAGE_SIZE,
      take: all ? 5000 : PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true } }),
    // Liste des agents (pour le filtre « Agent » et les photos).
    prisma.agent.findMany({
      select: { id: true, firstName: true, lastName: true, avatarUrl: true, active: true },
      orderBy: [{ order: "asc" }, { firstName: "asc" }],
    }),
    cutoff ? prisma.auditLog.count({ where: { createdAt: { lt: cutoff } } }) : Promise.resolve(0),
  ]);

  return NextResponse.json({
    logs,
    total,
    page,
    pageSize: PAGE_SIZE,
    entityTypes: entityTypes.map((e) => e.entityType).sort(),
    archivedBefore: cutoff ? cutoff.toISOString() : null,
    archivedCount,
    agents: actors.map((a) => ({ id: a.id, name: `${a.firstName} ${a.lastName}`, avatarUrl: a.avatarUrl, active: a.active })),
  });
}

// Archiver le journal : toutes les actions jusqu'à maintenant passent dans
// l'onglet « Archives » (consultables, filtrables, exportables). Même
// règle que pour vider : grade "Patron" uniquement.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; name?: string } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const agent = await prisma.agent.findUnique({ where: { id: user.id }, select: { grade: true } });
  if (agent?.grade !== "Patron") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (body?.action !== "archive") return NextResponse.json({ error: "Action inconnue" }, { status: 400 });

  const now = new Date();
  const count = await prisma.auditLog.count({ where: { createdAt: { lt: now } } });
  await prisma.appSetting.upsert({
    where: { key: ARCHIVE_KEY },
    update: { value: now.toISOString() },
    create: { key: ARCHIVE_KEY, value: now.toISOString() },
  });
  const actorName = user.name ?? "Le patron";
  await logActivity({
    actorId: user.id,
    actorName,
    action: "UPDATE",
    entityType: "Journal",
    summary: `${actorName} a archivé le journal d'activité (${count} action${count > 1 ? "s" : ""} au total dans les archives)`,
  });
  return NextResponse.json({ ok: true, archivedBefore: now.toISOString(), count });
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
