import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getArchivedWeekIds, getNewRecordWeekId } from "@/lib/accounting/week";
import { sortByHouseNumberDesc } from "@/lib/accounting/sort-sales";
import { canAccessPage } from "@/lib/page-access";
import { canViewAgentCompta } from "@/lib/accounting/compta-access";
import { hasServerPermission } from "@/lib/permissions-server";
import { GARAGE_TYPES } from "@/lib/accounting/garage-types";
import { logActivity } from "@/lib/audit-log";
import { isStaffGrade } from "@/lib/agent-filters";

export async function GET(req: NextRequest, { params }: { params: Promise<{ agentId: string }> }) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;

  const requestedWeekId = req.nextUrl.searchParams.get("weekId");
  if (requestedWeekId) {
    if (!session?.user || !(await hasServerPermission(user?.id, user?.role, "archiveComptabilite"))) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
  } else if (!session?.user || !(await canAccessPage("/comptabilite", user?.id, user?.role))) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { agentId } = await params;
  // Les archives restent régies par la permission "archiveComptabilite".
  if (!requestedWeekId && !(await canViewAgentCompta(user?.id, user?.role, agentId))) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const where = requestedWeekId
    ? { agentId, weekId: requestedWeekId }
    : { agentId, weekId: { notIn: await getArchivedWeekIds() } };
  const garageSales = await prisma.garageSale.findMany({ where });

  return NextResponse.json(sortByHouseNumberDesc(garageSales));
}

// Avec la permission "ventesAjouter" (comme pour les ventes) : saisir un
// garage directement sur la fiche d'un autre agent.
export async function POST(req: NextRequest, { params }: { params: Promise<{ agentId: string }> }) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; name?: string; role?: string } | undefined;
  if (!session?.user || !(await hasServerPermission(user?.id, user?.role, "ventesAjouter")))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { agentId } = await params;
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: { firstName: true, lastName: true, grade: true },
  });
  if (!agent) return NextResponse.json({ error: "Agent introuvable" }, { status: 404 });
  if (isStaffGrade(agent.grade)) {
    return NextResponse.json({ error: "Ce compte ne peut pas enregistrer de garage." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const type = body?.type?.trim();
  const name = body?.name?.trim() || null;
  const houseNumber = body?.houseNumber?.trim();
  const priceAmount = Number(body?.priceAmount);
  const date = body?.date ? new Date(body.date) : new Date();
  if (!GARAGE_TYPES.includes(type) || !houseNumber || !Number.isFinite(priceAmount) || priceAmount <= 0 || Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "Type, numéro d'habitation et prix sont requis." }, { status: 400 });
  }

  const weekId = await getNewRecordWeekId();
  const garageSale = await prisma.garageSale.create({
    data: { agentId, type, name, houseNumber, priceAmount, date, weekId },
  });
  const actorName = user!.name ?? "Admin";
  await logActivity({
    actorId: user!.id!,
    actorName,
    action: "CREATE",
    entityType: "GarageSale",
    entityId: garageSale.id,
    summary: `${actorName} a ajouté un garage à ${agent.firstName} ${agent.lastName} — ${type}, habitation #${houseNumber}, $${priceAmount.toLocaleString("fr-FR")}`,
  });

  return NextResponse.json(garageSale, { status: 201 });
}
