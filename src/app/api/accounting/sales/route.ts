import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNewRecordWeekId, getArchivedWeekIds } from "@/lib/accounting/week";
import { sortByHouseNumberDesc } from "@/lib/accounting/sort-sales";
import { titleCase } from "@/lib/text-case";
import { logActivity } from "@/lib/audit-log";
import { isStaffGrade } from "@/lib/agent-filters";

const COMPANY_PROFIT_RATE = 0.1;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const userId = (session.user as { id: string }).id;
  const archivedWeekIds = await getArchivedWeekIds();
  const sales = await prisma.sale.findMany({
    where: { agentId: userId, weekId: { notIn: archivedWeekIds } },
  });
  return NextResponse.json(sortByHouseNumberDesc(sales));
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const userId = (session.user as { id: string }).id;
  const actorName = session.user.name ?? "Agent";

  // "SEC" est un compte technique (secrétaire d'agence factice, voir
  // HIDDEN_FROM_AGENT_LISTS_WHERE) — il ne doit jamais pouvoir saisir de
  // vente, qui resterait de toute façon invisible partout en Comptabilité.
  const actor = await prisma.agent.findUnique({ where: { id: userId }, select: { grade: true } });
  if (isStaffGrade(actor?.grade)) {
    return NextResponse.json({ error: "Ce compte ne peut pas enregistrer de vente." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);

  const houseNumber = body?.houseNumber?.trim();
  const clientName = body?.clientName?.trim() ? titleCase(body.clientName.trim()) : "";
  const priceAmount = Number(body?.priceAmount);
  const clientPhone = body?.clientPhone?.trim() || null;
  const date = body?.date ? new Date(body.date) : new Date();

  if (!houseNumber || !clientName || !clientPhone || !Number.isFinite(priceAmount) || priceAmount <= 0) {
    return NextResponse.json({ error: "Numéro d'habitation, client, téléphone et prix sont requis." }, { status: 400 });
  }

  // Toujours l'étiquette « en cours » : une vente ne doit jamais tomber dans
  // une archive (bug quand on archivait avant lundi : la vente prenait le nom
  // de la semaine calendaire = celui de l'archive, et disparaissait).
  const weekId = await getNewRecordWeekId();
  const sale = await prisma.sale.create({
    data: {
      agentId: userId,
      houseNumber,
      clientName,
      clientPhone,
      priceAmount,
      date,
      weekId,
      companyProfit: priceAmount * COMPANY_PROFIT_RATE,
    },
  });

  await logActivity({
    actorId: userId,
    actorName,
    action: "CREATE",
    entityType: "Sale",
    entityId: sale.id,
    summary: `${actorName} a créé une vente — habitation #${houseNumber}, ${clientName}, $${priceAmount.toLocaleString("fr-FR")}`,
  });

  return NextResponse.json(sale, { status: 201 });
}
